"""
backend/core/ps_session.py
─────────────────────────────────────────────────────────────────────────────
PERSISTENT PLANT SIMULATION COM SINGLETON
─────────────────────────────────────────────────────────────────────────────

This module holds ONE Plant Simulation COM object for the entire lifetime of
the backend/worker process.  It is never written to disk — state lives only
in memory and is therefore automatically reset when the worker restarts.

Public API:
    get_ps()           → (ps_com, frame_path)   — lazy-initialises PS if needed
    get_state()        → dict                   — current model state snapshot
    update_state(d)    → None                   — replace state after execution
    reset_state()      → None                   — clear state (does NOT touch PS)

Thread safety:
    Uses threading.Lock so Temporal worker threads don't race on init.
    Each thread that calls get_ps() also calls pythoncom.CoInitialize() which
    is safe to call multiple times per thread.
─────────────────────────────────────────────────────────────────────────────
"""

import logging
import threading
import time

import pythoncom
import win32api
import win32com.client
import win32con

logger = logging.getLogger("ps_session")

# ── Module-level singleton ────────────────────────────────────────────────────
_ps: object = None          # COM handle
_frame: str | None = None   # ".Models.Model" etc.
_state: dict = {"objects": [], "connections": []}
_lock = threading.Lock()


# ── Registry helper ───────────────────────────────────────────────────────────

def _find_progid() -> str:
    base = "Tecnomatix.PlantSimulation.RemoteControl"
    # Direct fast-lookup for typical versions instead of enumerating HKCR
    for version in ["25.4", "25.3", "25.2", "25.1", "24.2", "24.1", "23.2", "23.1", "22.2", "22.1", "22.0", "16.1", "16.0"]:
        progid = f"{base}.{version}"
        try:
            hk = win32api.RegOpenKey(win32con.HKEY_CLASSES_ROOT, progid)
            win32api.RegCloseKey(hk)
            logger.info(f"[PS] ProgID resolved directly -> {progid}")
            return progid
        except Exception:
            continue
    logger.info(f"[PS] Fallback to base ProgID -> {base}")
    return base


# ── Frame discovery ───────────────────────────────────────────────────────────

def _discover_frame(ps) -> str | None:
    for name in ["Model", "Frame", "Modell", "NewModel", "Frame1"]:
        path = f".Models.{name}"
        try:
            ps.GetValue(f"{path}.name")
            logger.info(f"[PS] Frame discovered → {path}")
            return path
        except Exception:
            continue
    return None


# ── Public: get the COM handle ────────────────────────────────────────────────

def get_ps():
    """
    Return (ps_com_object, frame_path).

    On first call:
      1. Looks for an already-running PS instance (GetActiveObject).
      2. If none found, launches PS (Dispatch), calls NewModel(), waits.
      3. Discovers the canvas frame path.
      4. Caches everything in module-level variables.

    On subsequent calls: returns cached objects immediately.
    """
    global _ps, _frame

    # Initialize COM for this thread (safe to call multiple times)
    try:
        pythoncom.CoInitialize()
    except Exception:
        pass

    with _lock:
        if _ps is not None and _frame is not None:
            try:
                # Test connection to verify the COM server is still alive and responsive
                _ps.GetValue(f"{_frame}.name")
                logger.debug("[PS] Returning cached COM singleton.")
                return _ps, _frame
            except Exception as exc:
                logger.warning(f"[PS] Health check failed: {exc} — trying frame re-discovery before giving up.")
                # Don't immediately discard: maybe the model was renamed or re-opened.
                # Try to rediscover the frame on the SAME COM object first.
                new_frame = _discover_frame(_ps)
                if new_frame is not None:
                    _frame = new_frame
                    logger.info(f"[PS] Frame re-discovered → {_frame}. COM singleton still alive.")
                    return _ps, _frame
                # Only give up on this COM object if we truly can't find any frame
                logger.warning("[PS] Frame re-discovery also failed. COM singleton is dead. Re-initialising...")
                _ps = None
                _frame = None


        logger.info("[PS] Initialising Plant Simulation COM connection…")
        progid = _find_progid()

        # Try attaching to an existing running instance first
        for pid in [progid, "Tecnomatix.PlantSimulation.RemoteControl"]:
            try:
                _ps = win32com.client.GetActiveObject(pid)
                logger.info(f"[PS] Attached to existing instance via {pid}")
                break
            except pythoncom.com_error:
                continue

        if _ps is None:
            logger.info(f"[PS] No existing instance — launching via Dispatch({progid})…")
            _ps = win32com.client.Dispatch(progid)
            try:
                _ps.SetVisible(True)
            except Exception:
                pass
            logger.info("[PS] Waiting for Plant Simulation to initialise (4 s)…")
            time.sleep(4)
            try:
                _ps.NewModel()
                logger.info("[PS] NewModel() called — empty canvas ready.")
                time.sleep(2)
            except Exception as exc:
                logger.warning(f"[PS] NewModel() raised {exc} — continuing.")

        # Discover frame
        _frame = _discover_frame(_ps)
        if _frame is None:
            raise RuntimeError(
                "[PS] Could not find a frame inside .Models. "
                "Please open a model in Plant Simulation and retry."
            )

        logger.info(f"[PS] Singleton ready. Frame = {_frame}")
        return _ps, _frame



def get_library_for_class(cls: str) -> str:
    cls_lower = cls.lower()
    if cls_lower in [
        "pipe", "fluidsource", "fluiddrain", "tank", "mixer", 
        "continuousmixer", "portioner", "deportioner", "patchmatrix", "materialstable"
    ]:
        return "Fluids"
    if cls_lower in [
        "workplace", "footpath", "workerpool", "exporter", "broker", 
        "agvpool", "marker", "shiftcalendar", "lockoutzone", "worker"
    ]:
        return "Resources"
    if cls_lower in [
        "method", "variable", "datatable", "datalist", "datastack", 
        "dataqueue", "timesequence", "trigger", "generator", 
        "attributeexplorer", "filelink", "fileinterface"
    ]:
        return "InformationFlow"
    if cls_lower in [
        "comment", "display", "chart", "sankeydiagram", "costanalyzer", 
        "htmlreport", "dialog", "checkbox", "button", "dropdownlist"
    ]:
        return "UserInterface"
    return "MaterialFlow"


def scan_ps_state(ps, frame) -> dict:
    """
    Dynamically scan the active Plant Simulation canvas via COM,
    querying all objects and their attributes, and return the structured state.
    """
    try:
        num_nodes = int(ps.GetValue(f"{frame}.numNodes"))
    except Exception as exc:
        logger.error(f"[PS:Scan] Error reading node count from canvas: {exc}")
        return {"objects": [], "connections": []}

    scanned_objects = []
    scanned_connections = []
    seen_connections = set()

    for i in range(1, num_nodes + 1):
        node_ref = f"{frame}.node({i})"
        try:
            name = ps.GetValue(f"{node_ref}.name")
            cls = ps.GetValue(f"{node_ref}.class.name")
            x = int(ps.GetValue(f"{node_ref}.XPos"))
            y = int(ps.GetValue(f"{node_ref}.YPos"))

            # Skip the default simulation EventController
            if cls == "EventController":
                continue

            # Determine the library prefix based on the class name
            library = get_library_for_class(cls)

            obj_data = {
                "name": name,
                "type": cls,
                "library": library,
                "x": x,
                "y": y
            }

            # Query class-specific attributes
            if cls in ["Station", "SingleProc", "ParallelStation", "AssemblyStation", "DismantleStation"]:
                for attr_name, schema_key in [
                    ("ProcTime", "procTime"),
                    ("RecoveryTime", "recoveryTime"),
                    ("SetupTime", "setupTime"),
                    ("Availability", "availability"),
                ]:
                    try:
                        val = ps.GetValue(f"{node_ref}.{attr_name}")
                        obj_data[schema_key] = val
                    except Exception:
                        pass
            elif cls in ["Buffer", "Store", "PlaceBuffer"]:
                for attr_name, schema_key in [
                    ("capacity", "capacity"),
                    ("BufferType", "bufferType"),
                    ("bufferType", "bufferType"),
                ]:
                    try:
                        val = ps.GetValue(f"{node_ref}.{attr_name}")
                        if schema_key == "capacity":
                            val = int(val)
                        obj_data[schema_key] = val
                    except Exception:
                        pass

            scanned_objects.append(obj_data)

            # Discover exit connections/successors for this object (only for classes that can have successors)
            if cls in ["Source", "Station", "SingleProc", "ParallelStation", "AssemblyStation", "DismantleStation", "Buffer", "Store", "PlaceBuffer", "Conveyor", "Track", "TwoLaneTrack", "Line"]:
                try:
                    num_successors = int(ps.GetValue(f"{node_ref}.numSucc"))
                    for j in range(1, num_successors + 1):
                        succ_name = None
                        try:
                            succ_name = ps.GetValue(f"{node_ref}.succ({j}).name")
                        except Exception:
                            continue
                        if succ_name:
                            conn_key = (name, succ_name)
                            if conn_key not in seen_connections:
                                seen_connections.add(conn_key)
                                scanned_connections.append({
                                    "source": name,
                                    "target": succ_name
                                })
                except Exception:
                    pass

        except Exception as e:
            logger.warning(f"[PS:Scan] Failed to read node {i} details: {e}")
            continue

    return {
        "objects": scanned_objects,
        "connections": scanned_connections
    }


# ── Public: state management ──────────────────────────────────────────────────

def get_state() -> dict:
    """Return a copy of the current in-memory simulation state."""
    return dict(_state)


def update_state(new_state: dict) -> None:
    """Replace the in-memory state with new_state after a successful execution."""
    global _state
    _state = dict(new_state)
    logger.info(
        f"[PS] State updated — "
        f"{len(_state.get('objects', []))} objects, "
        f"{len(_state.get('connections', []))} connections."
    )


def reset_state() -> None:
    """
    Clear in-memory STATE without closing the Plant Simulation COM connection.

    IMPORTANT: This does NOT reset _ps or _frame.
    Resetting the COM singleton would force the next query to call Dispatch(),
    which opens a BRAND NEW Plant Simulation window — wiping the canvas.
    We only clear the in-memory object/connection list so the next scan
    re-reads reality from the same running PS instance.
    Called when the user explicitly resets the session via the API.
    """
    global _state
    _state = {"objects": [], "connections": []}
    logger.info("[PS] Session state cleared — COM singleton kept alive, same PS instance.")
