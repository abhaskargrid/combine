# Plant Simulation Python Automation — Developer Context & Reference

> **Purpose of this document:** Complete reference for any LLM or developer
> writing Python scripts that control Siemens Tecnomatix Plant Simulation via
> its COM (OLE Automation) interface. Contains every hard-won lesson, correct
> API patterns, and known pitfalls discovered during development on
> **Plant Simulation 25.4 / SimTalk 2.0** on Windows.

---

## Table of Contents

1. [Environment & Prerequisites](#1-environment--prerequisites)
2. [Architecture Overview](#2-architecture-overview)
3. [COM Connection — The Boilerplate](#3-com-connection--the-boilerplate)
4. [Frame Discovery — CRITICAL](#4-frame-discovery--critical)
5. [SimTalk Execution Rules](#5-simtalk-execution-rules)
6. [Creating Objects (createObject)](#6-creating-objects-createobject)
7. [str_to_obj() — CRITICAL for Method & Variable](#7-str_to_obj--critical-for-method--variable)
8. [Connecting Objects](#8-connecting-objects)
9. [Deleting Objects](#9-deleting-objects)
10. [Source & Drain Objects](#10-source--drain-objects)
11. [1-Station → 2-Buffer Split Routing](#11-1-station--2-buffer-split-routing)
12. [Interactive CLI Pattern](#12-interactive-cli-pattern)
13. [Full Class Library Reference](#13-full-class-library-reference)
14. [COM API Methods Reference](#14-com-api-methods-reference)
15. [Confirmed Working Code Patterns](#15-confirmed-working-code-patterns)
16. [Known Errors & Fixes](#16-known-errors--fixes)
17. [Complete Script Templates](#17-complete-script-templates)
18. [File Index](#18-file-index)

---

## 1. Environment & Prerequisites

| Item | Value |
|------|-------|
| **Plant Simulation version** | 25.4 (ProgID: `Tecnomatix.PlantSimulation.RemoteControl.25.4`) |
| **SimTalk version** | 2.0 |
| **OS** | Windows 10/11 |
| **Python** | 3.10+ |
| **Required packages** | `pywin32` (`pip install pywin32`) |
| **Virtual env** | `venv\Scripts\python.exe` in workspace root |
| **Frame name** | `.Models.Model` (PS 24-25 default) |

### Python imports required for every script

```python
import win32com.client
import win32api
import win32con
import pythoncom
import time
import sys
```

### Running scripts

```powershell
# From workspace root (c:\Users\abhaskar\Desktop\check)
venv\Scripts\python.exe -u files/<subfolder>/<script>.py
```

---

## 2. Architecture Overview

```
Python Script
    │
    │  COM / OLE Automation
    ▼
Tecnomatix.PlantSimulation.RemoteControl.25.4
    │
    ├── ps.SetVisible(True)
    ├── ps.SetNoMessageBox(True)      ← ALWAYS call this to prevent popup hangs
    ├── ps.NewModel()
    ├── ps.LoadModel(path)
    ├── ps.SetPathContext(simtalk_path)
    ├── ps.ExecuteSimTalk(script_string)
    ├── ps.GetValue(simtalk_path)
    └── ps.SetValue(simtalk_path, value)

Plant Simulation Object Hierarchy (SimTalk absolute paths)
    .                                  ← root
    ├── .Models                        ← Folder containing open models
    │   └── .Models.Model              ← The main canvas Frame (PS 24-25)
    │       ├── .Models.Model.Station_1
    │       ├── .Models.Model.Buffer_1
    │       └── ...
    ├── .MaterialFlow                  ← MaterialFlow Class Library
    │   ├── .MaterialFlow.Station
    │   ├── .MaterialFlow.Buffer
    │   ├── .MaterialFlow.Source
    │   ├── .MaterialFlow.Drain
    │   ├── .MaterialFlow.Connector
    │   ├── .MaterialFlow.Track
    │   └── ...
    ├── .Fluids                        ← Fluids Class Library
    │   ├── .Fluids.Pipe
    │   ├── .Fluids.FluidSource
    │   ├── .Fluids.Tank
    │   └── ...
    ├── .Resources                     ← Resources Class Library
    │   ├── .Resources.Workplace
    │   ├── .Resources.WorkerPool
    │   ├── .Resources.Worker          ← Worker MU (use .create() NOT createObject)
    │   └── ...
    ├── .InformationFlow               ← InformationFlow Class Library
    │   ├── .InformationFlow.Method    ← Use str_to_obj() wrapper!
    │   ├── .InformationFlow.Variable  ← Use str_to_obj() wrapper!
    │   ├── .InformationFlow.DataTable
    │   └── ...
    ├── .UserInterface                 ← UserInterface Class Library
    │   ├── .UserInterface.Comment
    │   ├── .UserInterface.Display
    │   └── ...
    └── .MUs                           ← Mobile Units Class Library
        ├── .MUs.Transporter           ← AGV (must createObject on Track, not Frame)
        └── .MUs.AGV
```

---

## 3. COM Connection — The Boilerplate

### Step A: Auto-detect the ProgID from the Windows Registry

The ProgID changes with every Plant Simulation version. Never hardcode it.
Always scan the registry to find the installed version.

```python
def find_plant_sim_progid() -> str:
    base_progid = "Tecnomatix.PlantSimulation.RemoteControl"
    found = []
    try:
        hkcr = win32api.RegOpenKey(win32con.HKEY_CLASSES_ROOT, "")
        idx = 0
        while True:
            try:
                key_name = win32api.RegEnumKey(hkcr, idx)
                if key_name.startswith(base_progid + "."):
                    found.append(key_name)
                idx += 1
            except Exception:
                break
        win32api.RegCloseKey(hkcr)
    except Exception:
        pass

    if found:
        found.sort(reverse=True)   # highest version first
        return found[0]

    return base_progid   # fallback: version-less generic ID
```

### Step B: Connect to running instance OR launch a new one

```python
def get_or_open_plant_sim(progid: str):
    """Returns (ps_com_object, was_just_opened: bool)"""

    # 1. Try attaching to a running instance (versioned ProgID)
    try:
        ps = win32com.client.GetActiveObject(progid)
        return ps, False
    except pythoncom.com_error:
        pass

    # 2. Try the version-less fallback ProgID
    base = "Tecnomatix.PlantSimulation.RemoteControl"
    if progid != base:
        try:
            ps = win32com.client.GetActiveObject(base)
            return ps, False
        except pythoncom.com_error:
            pass

    # 3. Launch a new instance
    ps = win32com.client.Dispatch(progid)
    return ps, True
```

### Step C: Initialise after launching

```python
ps, just_opened = get_or_open_plant_sim(progid)

# ALWAYS call SetNoMessageBox to prevent popup dialogs from hanging automation
try:
    ps.SetNoMessageBox(True)
except Exception:
    pass

ps.SetVisible(True)

if just_opened:
    time.sleep(4)          # wait for app to start
    ps.NewModel()          # create an empty model
    time.sleep(2)          # wait for model to load
```

> ⚠️ **CRITICAL:** Always call `ps.SetNoMessageBox(True)` immediately after
> connecting. Without it, Plant Simulation may open error dialog popups during
> COM automation which block Python indefinitely, causing the script to hang.

---

## 4. Frame Discovery — CRITICAL

> ⚠️ **NEVER hardcode the frame name.** It changes across PS versions,
> languages, and open files. Always probe at runtime.

### Why the frame name varies

| PS Version | Default frame name | SimTalk path |
|-----------|-------------------|--------------| 
| PS 16–23  | `Frame`           | `.Models.Frame` |
| PS 24–25  | `Model`           | `.Models.Model` ← **This project** |
| German PS | `Modell`          | `.Models.Modell` |
| Custom    | File name         | `.Models.<filename>` |

### Correct discovery pattern

```python
def discover_frame_path(ps) -> str | None:
    """
    Silently probes well-known frame names.
    Returns the first absolute SimTalk path that responds.
    Returns None if no model is open.
    """
    candidates = ["Model", "Frame", "Modell", "NewModel", "Frame1"]

    for name in candidates:
        path = f".Models.{name}"
        try:
            ps.GetValue(f"{path}.name")   # raises if path doesn't exist
            return path
        except Exception:
            continue

    return None
```

### What DOES NOT work

```python
# ❌ WRONG — GetValue does NOT support method calls or expressions
ps.GetValue(".Models.numObjects")      # → "Unknown identifier 'NumObjects'"
ps.GetValue(".Models.getObject(1)")    # → error

# ❌ WRONG — root. prefix doesn't work in GetValue
ps.GetValue("root.Models.Model.name") # → error
```

---

## 5. SimTalk Execution Rules

### `ps.ExecuteSimTalk(script)` — what you must know

1. **Context is isolated per call.** Variables declared in one call do NOT
   persist to the next call.
2. **Use absolute dot-paths** (`.Models.Model.Station_1`) not `root.` prefix.
3. **`SetPathContext` must be called before `ExecuteSimTalk`** to set the
   working context for bare names.
4. **`GetValue` only reads simple attribute values.** It cannot execute
   method calls. Use `ExecuteSimTalk` for anything dynamic.
5. **`numObjects` is NOT available via `GetValue`.** Use SimTalk's
   `getObject(n)` inside an `ExecuteSimTalk` call instead.

### Path syntax reference

```simtalk
-- Absolute path (always works in ExecuteSimTalk)
.Models.Model.Station_1.name

-- Relative path (works only if SetPathContext is set to parent)
Station_1.name

-- root. prefix  (SimTalk 2.0 syntax — works INSIDE ExecuteSimTalk but NOT in GetValue)
root.Models.Model.Station_1
```

### SetPathContext pattern

```python
# Always set context before ExecuteSimTalk
ps.SetPathContext(frame_path)          # e.g. ".Models.Model"
ps.ExecuteSimTalk("var x : object; x := Station_1;")
```

---

## 6. Creating Objects (`createObject`)

### Syntax

```simtalk
var obj : object;
obj := <ClassLibraryPath>.createObject(<DestinationFrame>, xPos, yPos, "ObjectName");
```

### Arguments

| Argument | Type | Notes |
|----------|------|-------|
| `DestinationFrame` | object path | Full absolute path e.g. `.Models.Model` |
| `xPos` | integer | Canvas X position in pixels |
| `yPos` | integer | Canvas Y position in pixels |
| `"ObjectName"` | string | Name the object will have in the model |

### Standard pattern (with candidate fallback)

```python
for cls_path in candidates:
    script = (
        f"var o : object; "
        f"o := {cls_path}.createObject({frame_path}, {x}, {y}, \"{name}\");"
    )
    try:
        ps.ExecuteSimTalk(script)
        print(f"[OK] Created '{name}' using '{cls_path}'")
        break
    except Exception:
        continue
```

---

## 7. `str_to_obj()` — CRITICAL for Method & Variable

> ⚠️ **CRITICAL:** Some SimTalk class paths (specifically `.InformationFlow.Method`
> and `.InformationFlow.Variable`) evaluate to their _value_ rather than the
> class object when used directly in SimTalk code. This causes:
> - `"A 'void' cannot accept the method 'createObject'"` for `Method`
> - `"A 'integer' cannot accept the method 'createObject'"` for `Variable`
>
> **Fix:** Wrap the class path string in `str_to_obj()` to force resolution
> as an object reference.

### Wrong (will fail for Method and Variable)

```python
script = f"var o : object; o := .InformationFlow.Method.createObject({fp}, 100, 100, \"Method_1\");"
# → Error: "A 'void' cannot accept the method 'createObject'."
```

### Correct (use str_to_obj)

```python
script = f"var o : object; o := str_to_obj(\".InformationFlow.Method\").createObject({fp}, 100, 100, \"Method_1\");"
# ✅ Works!
```

### When to use str_to_obj

Use `str_to_obj()` for **all** class paths as a safe default — it is
harmless for classes that work without it, and required for `Method` and
`Variable`. The InformationFlow and UserInterface scripts in this project
already use this pattern for all object creation.

```python
# General safe pattern for ALL class libraries
script = (
    f"var o : object; "
    f"o := str_to_obj(\"{cls_path}\").createObject({frame_path}, {x}, {y}, \"{name}\");"
)
```

---

## 8. Connecting Objects

> ⚠️ **`station.successor := buffer` does NOT work in PS 25 / SimTalk 2.0.**
> Use `.MaterialFlow.Connector.connect()` instead.

### Correct method — PS 24+ / SimTalk 2.0

The `connect()` is a **class-level static method** on `Connector`.
You do NOT create a Connector instance first.

```simtalk
-- Syntax
.MaterialFlow.Connector.connect(startObject, endObject);

-- With explicit side specification (optional)
-- Sides: 0=Right, 1=Bottom, 2=Left, 3=Top
.MaterialFlow.Connector.connect(startObject, endObject, sideStart, sideEnd);
```

### In Python (referencing objects by absolute path)

> ⚠️ **Objects must be referenced by their absolute path** in the second
> `ExecuteSimTalk` call because variables from the first call do not persist.

```python
# After Station_1 and Buffer_1 have been created:
sp = f"{frame_path}.Station_1"   # e.g. ".Models.Model.Station_1"
bp = f"{frame_path}.Buffer_1"    # e.g. ".Models.Model.Buffer_1"

script = f".MaterialFlow.Connector.connect({sp}, {bp});"
ps.SetPathContext(frame_path)
ps.ExecuteSimTalk(script)
```

### For Fluids objects

```python
# Fluid connections use the same Connector pattern
connections = [
    ("FluidSource_1", "Pipe_1"),
    ("Pipe_1", "Tank_1"),
    ("Tank_1", "Pipe_2"),
    ("Pipe_2", "Portioner_1"),
    ("Portioner_1", "Drain_1"),
]
for src, dest in connections:
    for script in [
        f".MaterialFlow.Connector.connect({frame_path}.{src}, {frame_path}.{dest});",
        f".MaterialFlow.Connector.connect({frame_path}.{src}, {frame_path}.{dest}, 0, 2);",
        f"{frame_path}.{src}.successor := {frame_path}.{dest};",
    ]:
        try:
            ps.ExecuteSimTalk(script)
            break
        except Exception:
            continue
```

---

## 9. Deleting Objects

> ⚠️ **`object.delete` does NOT exist in SimTalk 2.0 / PS 25.x.**
> The correct method is **`object.deleteObject`**.

```python
# ✅ Correct — no post-delete verification call
ps.SetPathContext(frame_path)
ps.ExecuteSimTalk(f"{frame_path}.Station_1.deleteObject;")
print("Deleted.")   # trust no-exception = success

# ❌ WRONG — do NOT call GetValue after deletion
# ps.GetValue(f"{frame_path}.Station_1.name")  ← triggers PS error dialog
```

---

## 10. Source & Drain Objects

A **Source** generates entities (MUs) and injects them into the model.
A **Drain** (Sink) absorbs entities and removes them from the model.
Together with a Station they form the minimal runnable simulation loop:

```
Source_1  →  Station_1  →  Drain_1
```

### Class names

| Object | Class path | Fallback |
|--------|-----------|----------|
| Source | `.MaterialFlow.Source` | `.MaterialFlow.EntityGenerator` |
| Drain  | `.MaterialFlow.Drain`  | `.MaterialFlow.Sink`, `.MaterialFlow.EntityExit` |

```python
script = (
    f"var src : object; "
    f"src := .MaterialFlow.Source.createObject({fp},  50, 150, \"Source_1\"); "
    f"var stn : object; "
    f"stn := .MaterialFlow.Station.createObject({fp}, 300, 150, \"Station_1\"); "
    f"var drn : object; "
    f"drn := .MaterialFlow.Drain.createObject({fp},  550, 150, \"Drain_1\");"
)
ps.SetPathContext(fp)
ps.ExecuteSimTalk(script)
```

---

## 11. 1-Station → 2-Buffer Split Routing

A Station can feed two Buffers of equal capacity (50/50 alternating split).

### Step 1 — Create objects

```python
script = (
    f"var s:object; s:=.MaterialFlow.Station.createObject({fp},100,150,\"Station_1\"); "
    f"var b1:object; b1:=.MaterialFlow.Buffer.createObject({fp},400,50,\"Buffer_1\"); b1.capacity:=10; "
    f"var b2:object; b2:=.MaterialFlow.Buffer.createObject({fp},400,250,\"Buffer_2\"); b2.capacity:=10;"
)
ps.SetPathContext(fp)
ps.ExecuteSimTalk(script)
```

### Step 2 — Connect (two arrows from Station)

```python
# One Connector.connect() call per arrow
ps.ExecuteSimTalk(f".MaterialFlow.Connector.connect({fp}.Station_1, {fp}.Buffer_1);")
ps.ExecuteSimTalk(f".MaterialFlow.Connector.connect({fp}.Station_1, {fp}.Buffer_2);")
```

### Step 3 — Set alternating routing (exitControl)

In PS 25.x `routingStrategy` attribute does NOT exist on `Station`.
The correct approach is an **exitControl method** using a counter Variable:

```python
# Create a counter Variable on the frame
ps.ExecuteSimTalk(
    f'if {fp}.getObj("routeCount") = void then '
    f'    var cnt:object; '
    f'    cnt:=.InformationFlow.Variable.createObject({fp},0,0,"routeCount"); '
    f'    cnt.value:=0; '
    f'end;'
)

# Write the exitControl body via SetValue
exit_body = (
    f"param MU:object; "
    f"{fp}.routeCount.value := {fp}.routeCount.value + 1; "
    f"if ({fp}.routeCount.value mod 2) = 1 then MU.moveTo({fp}.Buffer_1); "
    f"else MU.moveTo({fp}.Buffer_2); end;"
)
ps.SetValue(f"{fp}.Station_1.exitControl", exit_body)
```

---

## 12. Interactive CLI Pattern

For an interactive session that keeps a **persistent COM connection** and
responds to numbered menu commands:

```python
# Always launch fresh — never attach to existing instance
ps = win32com.client.Dispatch(progid)
ps.SetVisible(True)
ps.SetNoMessageBox(True)
time.sleep(4)
ps.NewModel()
time.sleep(2)

frame = discover_frame_path(ps)   # one-time discovery

MENU = """1 Create Station  2 Create Buffer  3 Connect  4 Delete  0 Exit"""

while True:
    choice = input("Command: ").strip()
    if choice == "0": break
    elif choice == "1": op_create_station(ps, frame)
    elif choice == "2": op_create_buffer(ps, frame)
    elif choice == "3": op_connect(ps, frame)
    elif choice == "4": op_delete(ps, frame)
```

---

## 13. Full Class Library Reference

### `.MaterialFlow` class library

| Class | Path | Notes |
|-------|------|-------|
| Station | `.MaterialFlow.Station` | Modern station (PS 16+) |
| SingleProc | `.MaterialFlow.SingleProc` | Classic station, has `successor` attr |
| Buffer | `.MaterialFlow.Buffer` | Buffer with capacity (PS 16+) |
| Store | `.MaterialFlow.Store` | Older buffer class |
| PlaceBuffer | `.MaterialFlow.PlaceBuffer` | Mid-version buffer |
| Source | `.MaterialFlow.Source` | Entity generator |
| Drain | `.MaterialFlow.Drain` | Entity absorber/sink |
| Connector | `.MaterialFlow.Connector` | Flow connector (static connect()) |
| Frame | `.MaterialFlow.Frame` | Sub-frame container |
| ParallelStation | `.MaterialFlow.ParallelStation` | Parallel processing station |
| AssemblyStation | `.MaterialFlow.AssemblyStation` | Assembly station |
| DismantleStation | `.MaterialFlow.DismantleStation` | Dismantle station |
| PickAndPlace | `.MaterialFlow.PickAndPlace` | Pick and place station |
| Sorter | `.MaterialFlow.Sorter` | Sorting station |
| Conveyor | `.MaterialFlow.Conveyor` | Conveyor (length-oriented) |
| AngularConverter | `.MaterialFlow.AngularConverter` | Angular direction converter |
| Turntable | `.MaterialFlow.Turntable` | Rotating turntable |
| Turnplate | `.MaterialFlow.Turnplate` | Rotating turnplate |
| Track | `.MaterialFlow.Track` | AGV track path (length-oriented) |
| TwoLaneTrack | `.MaterialFlow.TwoLaneTrack` | Dual-lane AGV track |
| FlowControl | `.MaterialFlow.FlowControl` | Flow control station |
| Cycle | `.MaterialFlow.Cycle` | Cycle element |

### `.MUs` class library (Mobile Units)

| Class | Path | Notes |
|-------|------|-------|
| Transporter | `.MUs.Transporter` | AGV transporter |
| AGV | `.MUs.AGV` | Alternative AGV class |

> ⚠️ **CRITICAL for AGVs:** Transporters must be created ON a Track object
> (not on the Frame). The Track must be created first.
> ```python
> # WRONG — creates on frame, fails with adoption error
> agv := .MUs.Transporter.createObject(frame_path, 0, 0, "AGV_1")
>
> # CORRECT — creates on the Track
> agv := .MUs.Transporter.createObject(frame_path.Track_1, 2.5, 0, "AGV_1")
> ```

### `.Fluids` class library

| Class | Path | Fallbacks |
|-------|------|-----------|
| Pipe | `.Fluids.Pipe` | `.Fluids.Piping`, `.Fluids.FluidPipe` |
| FluidSource | `.Fluids.FluidSource` | `.Fluids.Source` |
| FluidDrain | `.Fluids.FluidDrain` | `.Fluids.FluidSink`, `.Fluids.Drain` |
| Tank | `.Fluids.Tank` | `.Fluids.FluidTank` |
| Mixer | `.Fluids.Mixer` | `.Fluids.FluidMixer` |
| ContinuousMixer | `.Fluids.ContinuousMixer` | `.Fluids.ContiMixer` |
| Portioner | `.Fluids.Portioner` | — |
| DePortioner | `.Fluids.DePortioner` | `.Fluids.Deportioner` |
| PatchMatrix | `.Fluids.PatchMatrix` | `.Fluids.PipingMatrix` |
| MaterialsTable | `.Fluids.MaterialsTable` | `.Fluids.MaterialTable` |

### `.Resources` class library

| Class | Path | Notes |
|-------|------|-------|
| Workplace | `.Resources.Workplace` | Worker workplace |
| FootPath | `.Resources.FootPath` | Path for workers (length-oriented) |
| WorkerPool | `.Resources.WorkerPool` | Container for workers |
| Worker | `.Resources.Worker` | Worker MU — use `.create(pool)` NOT `createObject` |
| Exporter | `.Resources.Exporter` | Resource exporter |
| Broker | `.Resources.Broker` | Resource broker |
| AGVPool | `.Resources.AGVPool` | Container for AGVs |
| Marker | `.Resources.Marker` | Marker object |
| ShiftCalendar | `.Resources.ShiftCalendar` | Shift schedule |
| LockoutZone | `.Resources.LockoutZone` | Worker lockout zone |

> ⚠️ **Worker MU special creation pattern:**
> Workers are created INSIDE a WorkerPool using `.create()`, not `createObject()`:
> ```python
> script = (
>     f"var w : object; "
>     f"w := .Resources.Worker.create({frame_path}.WorkerPool_1); "
>     f"if w /= void then w.name := \"Worker_1\"; end;"
> )
> ps.ExecuteSimTalk(script)
> ```

### `.InformationFlow` class library

| Class | Path | Notes |
|-------|------|-------|
| Method | `.InformationFlow.Method` | **Must use str_to_obj() wrapper** |
| Variable | `.InformationFlow.Variable` | **Must use str_to_obj() wrapper** |
| DataTable | `.InformationFlow.DataTable` | Data table |
| DataList | `.InformationFlow.DataList` | Data list |
| DataStack | `.InformationFlow.DataStack` | LIFO data stack |
| DataQueue | `.InformationFlow.DataQueue` | FIFO data queue |
| TimeSequence | `.InformationFlow.TimeSequence` | Time-sequenced events |
| Trigger | `.InformationFlow.Trigger` | Event trigger |
| Generator | `.InformationFlow.Generator` | Event generator |
| AttributeExplorer | `.InformationFlow.AttributeExplorer` | Attribute inspector |
| FileLink | `.InformationFlow.FileLink` | File link |
| FileInterface | `.InformationFlow.FileInterface` | File interface |

### `.UserInterface` class library

| Class | Path | Notes |
|-------|------|-------|
| Comment | `.UserInterface.Comment` | Text comment/annotation |
| Display | `.UserInterface.Display` | Value display widget |
| Chart | `.UserInterface.Chart` | Chart/graph widget |
| SankeyDiagram | `.UserInterface.SankeyDiagram` | Sankey flow diagram |
| CostAnalyzer | `.UserInterface.CostAnalyzer` | Cost analysis widget |
| HtmlReport | `.UserInterface.HtmlReport` | HTML report |
| Dialog | `.UserInterface.Dialog` | Custom dialog |
| Checkbox | `.UserInterface.Checkbox` | Checkbox input |
| Button | `.UserInterface.Button` | Button widget |
| DropDownList | `.UserInterface.DropDownList` | Dropdown list widget |

> ⚠️ **`Toolbar`** is not a canvas-level object in any class library.
> It is a toolbox UI configuration and **cannot be instantiated** via
> `createObject`. Omit it from all automation scripts.

### Frame paths by PS version

| PS Version | Frame name | SimTalk path |
|-----------|-----------|-------------|
| PS 16–23  | `Frame`   | `.Models.Frame` |
| PS 24–25  | `Model`   | `.Models.Model` ← **This project** |

---

## 14. COM API Methods Reference

### Available methods on the PS COM object (`ps`)

| Method | Signature | Notes |
|--------|-----------|-------|
| `SetVisible` | `ps.SetVisible(bool)` | Show/hide the Plant Simulation window |
| `SetNoMessageBox` | `ps.SetNoMessageBox(bool)` | **Always call True** — prevents hang-causing popups |
| `NewModel` | `ps.NewModel()` | Create a new empty model |
| `LoadModel` | `ps.LoadModel(file_path: str)` | Open a `.spp` model file |
| `SaveModel` | `ps.SaveModel(file_path: str)` | Save the current model |
| `CloseModel` | `ps.CloseModel(save: bool)` | Close the current model |
| `SetPathContext` | `ps.SetPathContext(path: str)` | Set SimTalk working context |
| `ExecuteSimTalk` | `ps.ExecuteSimTalk(script: str)` | Run a SimTalk script string |
| `GetValue` | `ps.GetValue(path: str)` | Read a simple attribute value |
| `SetValue` | `ps.SetValue(path: str, value)` | Set a simple attribute value |
| `StartSimulation` | `ps.StartSimulation()` | Start the simulation run |
| `StopSimulation` | `ps.StopSimulation()` | Stop the simulation |
| `ResetSimulation` | `ps.ResetSimulation()` | Reset the simulation |
| `Quit` | `ps.Quit()` | Close Plant Simulation entirely |

---

## 15. Confirmed Working Code Patterns

These patterns have been **tested and confirmed working** on PS 25.4.

### Pattern 1: Full startup sequence

```python
progid = find_plant_sim_progid()
ps, just_opened = get_or_open_plant_sim(progid)
ps.SetNoMessageBox(True)      # ← ALWAYS
ps.SetVisible(True)

if just_opened:
    time.sleep(4)
    ps.NewModel()
    time.sleep(2)

frame_path = discover_frame_path(ps)
```

### Pattern 2: Create Station

```python
ps.SetPathContext(".Models.Model")
ps.ExecuteSimTalk(
    'var s : object; '
    's := .MaterialFlow.Station.createObject(.Models.Model, 100, 100, "Station_1");'
)
```

### Pattern 3: Create AGV on Track

```python
# Step 1: Create track
ps.ExecuteSimTalk(
    f'var t:object; t:=.MaterialFlow.Track.createObject({fp}, 650, 150, "Track_1"); '
    f't.Length := 5;'
)
# Step 2: Create AGV ON the track (not on frame)
ps.ExecuteSimTalk(
    f'var agv:object; agv:=.MUs.Transporter.createObject({fp}.Track_1, 2.5, 0, "AGV_1");'
)
```

### Pattern 4: Create Worker inside WorkerPool

```python
# Workers use .create() NOT .createObject()
ps.ExecuteSimTalk(
    f'var w : object; '
    f'w := .Resources.Worker.create({fp}.WorkerPool_1); '
    f'if w /= void then w.name := "Worker_1"; end;'
)
```

### Pattern 5: Create InformationFlow objects (str_to_obj)

```python
# Method and Variable MUST use str_to_obj()
for cls_path in [".InformationFlow.Method", ".InformationFlow.Variable"]:
    script = (
        f"var o : object; "
        f"o := str_to_obj(\"{cls_path}\").createObject({fp}, 100, 100, \"{name}\");"
    )
    ps.ExecuteSimTalk(script)
```

### Pattern 6: Source → Station → Drain pipeline

```python
fp = ".Models.Model"
ps.SetPathContext(fp)
ps.ExecuteSimTalk(
    f'var src:object; src:=.MaterialFlow.Source.createObject({fp},50,150,"Source_1"); '
    f'var stn:object; stn:=.MaterialFlow.Station.createObject({fp},300,150,"Station_1"); '
    f'var drn:object; drn:=.MaterialFlow.Drain.createObject({fp},550,150,"Drain_1");'
)
ps.ExecuteSimTalk(f'.MaterialFlow.Connector.connect({fp}.Source_1,  {fp}.Station_1);')
ps.ExecuteSimTalk(f'.MaterialFlow.Connector.connect({fp}.Station_1, {fp}.Drain_1);')
```

### Pattern 7: Delete an object

```python
ps.SetPathContext(".Models.Model")
ps.ExecuteSimTalk(".Models.Model.Station_1.deleteObject;")
print("Deleted.")  # no exception = confirmed deleted

# ❌ Never do this after deletion:
# ps.GetValue(".Models.Model.Station_1.name")  ← PS shows error dialog
```

---

## 16. Known Errors & Fixes

| Error message | Cause | Fix |
|---------------|-------|-----|
| `Unknown identifier 'NumObjects'` | `ps.GetValue(".Models.numObjects")` — not supported | Use the silent probe pattern to discover the frame |
| `Unknown identifier 'Frame'` (or `'Model'`) | Wrong frame name for this PS version | Use `discover_frame_path()` to probe candidates |
| `Unknown identifier 'successor'` | `station.successor := buffer` on a `Station` in SimTalk 2.0 | Use `.MaterialFlow.Connector.connect(station, buffer)` |
| `Cannot create object` on Connector | Used `Connector.createObject()` — wrong | Call `connect()` directly on the class, never `createObject` |
| `Unknown identifier 'delete'` | `obj.delete` is SimTalk 1.x, removed in 2.0 | Use `obj.deleteObject` instead |
| `Unknown identifier '<ObjectName>'` after deletion | Called `GetValue(path.name)` after `deleteObject` — path is gone | Never verify deletion with `GetValue`; trust no-exception = deleted |
| `Unknown identifier 'routingStrategy'` | `Station.routingStrategy` does not exist in PS 25.x | Use exitControl method with a counter Variable for alternating routing |
| Variables from one `ExecuteSimTalk` not in next | Each call has isolated scope | Reference objects by absolute path in subsequent calls |
| `Exception occurred` from `GetValue` | Path doesn't exist or method syntax not supported | Wrap in try/except and probe fallback paths |
| `A 'void' cannot accept the method 'createObject'` | `.InformationFlow.Method` resolves to void when used directly | Use `str_to_obj(".InformationFlow.Method").createObject(...)` |
| `A 'integer' cannot accept the method 'createObject'` | `.InformationFlow.Variable` resolves to integer type, not a class | Use `str_to_obj(".InformationFlow.Variable").createObject(...)` |
| `Argument 1 is neither a Frame nor a Folder` | AGV/Transporter `createObject` called with frame path | Create AGV on the Track object path (e.g. `{fp}.Track_1`), not on frame |
| `You may only create new objects in a folder or Frame` | Same as above — MUs must be placed inside their container | Use the Track or WorkerPool path as the first createObject argument |
| Script hangs / COM freezes indefinitely | Plant Simulation opened a modal error dialog waiting for user input | Always call `ps.SetNoMessageBox(True)` right after COM connection |

---

## 17. Complete Script Templates

### Template A — Full startup boilerplate (copy into every script)

```python
import win32com.client, win32api, win32con, pythoncom, time, sys

def find_plant_sim_progid():
    base_progid = "Tecnomatix.PlantSimulation.RemoteControl"
    found = []
    try:
        hkcr = win32api.RegOpenKey(win32con.HKEY_CLASSES_ROOT, "")
        idx = 0
        while True:
            try:
                key_name = win32api.RegEnumKey(hkcr, idx)
                if key_name.startswith(base_progid + "."):
                    found.append(key_name)
                idx += 1
            except Exception:
                break
        win32api.RegCloseKey(hkcr)
    except Exception:
        pass
    if found:
        found.sort(reverse=True)
        return found[0]
    return base_progid

def get_or_open_plant_sim(progid):
    try:
        ps = win32com.client.GetActiveObject(progid)
        return ps, False
    except pythoncom.com_error:
        pass
    base = "Tecnomatix.PlantSimulation.RemoteControl"
    if progid != base:
        try:
            ps = win32com.client.GetActiveObject(base)
            return ps, False
        except pythoncom.com_error:
            pass
    ps = win32com.client.Dispatch(progid)
    return ps, True

def discover_frame_path(ps):
    for name in ["Model", "Frame", "Modell", "NewModel", "Frame1"]:
        path = f".Models.{name}"
        try:
            ps.GetValue(f"{path}.name")
            return path
        except Exception:
            continue
    return None

progid = find_plant_sim_progid()
ps, just_opened = get_or_open_plant_sim(progid)
ps.SetNoMessageBox(True)     # prevent popup hangs
ps.SetVisible(True)

if just_opened:
    time.sleep(4)
    ps.NewModel()
    time.sleep(2)

fp = discover_frame_path(ps)
```

### Template B — Create Track + AGV

```python
# Step 1: Create track
ps.ExecuteSimTalk(
    f'var t:object; t:=.MaterialFlow.Track.createObject({fp}, 650, 150, "Track_1"); '
    f't.Length := 5;'
)
# Step 2: Create AGV on the track (first arg = track path, not frame)
ps.ExecuteSimTalk(
    f'var agv:object; agv:=.MUs.Transporter.createObject({fp}.Track_1, 2.5, 0, "AGV_1");'
)
```

### Template C — Create InformationFlow object (str_to_obj)

```python
objects = [
    (".InformationFlow.Method",   "Method_1",   100, 100),
    (".InformationFlow.Variable", "Variable_1", 300, 100),
    (".InformationFlow.DataTable","DataTable_1", 500, 100),
]
for cls_path, name, x, y in objects:
    script = (
        f"var o : object; "
        f"o := str_to_obj(\"{cls_path}\").createObject({fp}, {x}, {y}, \"{name}\");"
    )
    try:
        ps.ExecuteSimTalk(script)
        print(f"[OK] Created '{name}'")
    except Exception as e:
        print(f"[ERROR] {name}: {e}")
```

### Template D — Create Worker inside WorkerPool

```python
# First create the pool
ps.ExecuteSimTalk(
    f'var wp:object; wp:=.Resources.WorkerPool.createObject({fp}, 500, 100, "WorkerPool_1");'
)
# Then create the worker inside the pool
ps.ExecuteSimTalk(
    f'var w:object; w:=.Resources.Worker.create({fp}.WorkerPool_1); '
    f'if w /= void then w.name := "Worker_1"; end;'
)
```

---

## 18. File Index

| File | Purpose |
|------|---------|
| [`files/createstation.py`](files/createstation.py) | Creates all major MaterialFlow objects: Frame, ParallelStation, AssemblyStation, DismantleStation, PickAndPlace, Store, Sorter, Conveyor, AngularConverter, Turntable, Turnplate, Track, TwoLaneTrack, FlowControl, Cycle + AGV on Track |
| [`files/createbuffer.py`](files/createbuffer.py) | Creates a single Buffer with capacity |
| [`files/create_station_buffer_connected.py`](files/create_station_buffer_connected.py) | Creates Station + Buffer and connects them |
| [`files/station_split_two_buffers.py`](files/station_split_two_buffers.py) | Station connected to 2 equal Buffers with alternating routing |
| [`files/source_station_drain.py`](files/source_station_drain.py) | Full pipeline: Source → Station → Drain |
| [`files/station_buffer_extended_layout.py`](files/station_buffer_extended_layout.py) | Extended layout: Source → 3 Stations, 3 Buffers, Drain |
| [`files/build_connected_simulation.py`](files/build_connected_simulation.py) | Large connected simulation with AGV transport, double stations, parallel station, collector, road layout |
| [`files/build_5_station_agv.py`](files/build_5_station_agv.py) | 5-station assembly line: Source → 3 Stations → AGV Track → 2 Stations → Drain, with Weibull failure modes |
| [`files/plant_sim_cli.py`](files/plant_sim_cli.py) | Interactive numbered-menu CLI (create/connect/delete) |
| [`files/test_delete.py`](files/test_delete.py) | Diagnostic: tests all delete methods, confirms `deleteObject` |
| [`files/temp.py`](files/temp.py) | Scratch/test file |
| [`files/fluid/create_fluid_objects.py`](files/fluid/create_fluid_objects.py) | Creates all Fluids objects: Pipe, FluidSource, FluidDrain, Tank, Mixer, ContinuousMixer, Portioner, DePortioner, PatchMatrix, MaterialsTable |
| [`files/fluid/build_connected_fluids.py`](files/fluid/build_connected_fluids.py) | Creates Fluids pipeline: FluidSource → Pipe → Tank → Pipe → Portioner → Drain, with connections |
| [`files/Resources/create_resource_objects.py`](files/Resources/create_resource_objects.py) | Creates Resources objects: Workplace, Footpath, WorkerPool, Worker (in pool), Exporter, Broker, AGVPool, Marker, ShiftCalendar, LockoutZone |
| [`files/Informationflow/create_information_flow_objects.py`](files/Informationflow/create_information_flow_objects.py) | Creates InformationFlow objects: Method, Variable (both via str_to_obj), DataTable, DataList, DataStack, DataQueue, TimeSequence, Trigger, Generator, AttributeExplorer, FileLink, FileInterface |
| [`files/UserInterface/create_user_interface_objects.py`](files/UserInterface/create_user_interface_objects.py) | Creates UserInterface objects: Comment, Display, Chart, SankeyDiagram, CostAnalyzer, HtmlReport, Dialog, Checkbox, Button, DropDownList |
| [`run.py`](run.py) | Original entry-point / scratch file |

---

*Tested on: Plant Simulation 25.4 · SimTalk 2.0 · Windows 11 · Python 3.12*
