# SimTalk Script Reference — Manual Execution Guide

> **Purpose:** Pure SimTalk scripts you can copy and paste directly into the
> Plant Simulation **SimTalk Editor** or **Method Editor** and run manually —
> no Python, no COM, no external tooling required.
>
> **Target version:** Plant Simulation 25.4 · SimTalk 2.0 (English installation)

---

## Table of Contents

1. [How to Run SimTalk Manually](#1-how-to-run-simtalk-manually)
2. [SimTalk Syntax Essentials](#2-simtalk-syntax-essentials)
3. [Path & Object Reference Rules](#3-path--object-reference-rules)
4. [Script: Create a Station](#4-script-create-a-station)
5. [Script: Create a Buffer](#5-script-create-a-buffer)
6. [Script: Create Station + Buffer + Connect](#6-script-create-station--buffer--connect)
7. [Script: Set Object Properties](#7-script-set-object-properties)
8. [Script: Delete an Object](#8-script-delete-an-object)
9. [Script: Source → Station → Drain Pipeline](#9-script-source--station--drain-pipeline)
10. [Script: 1 Station → 2 Equal Buffers (Split)](#10-script-1-station--2-equal-buffers-split)
11. [Script: Read & Print Object Info](#11-script-read--print-object-info)
12. [Script: Create Multiple Stations in a Row](#12-script-create-multiple-stations-in-a-row)
13. [Script: Create a Full Mini Production Line](#13-script-create-a-full-mini-production-line)
14. [Script: Create a Track and an AGV (Transporter)](#14-script-create-a-track-and-an-agv-transporter)
15. [Script: Create All MaterialFlow Objects](#15-script-create-all-materialflow-objects)
16. [Script: Create Fluids Pipeline](#16-script-create-fluids-pipeline)
17. [Script: Create Resources Objects](#17-script-create-resources-objects)
18. [Script: Create InformationFlow Objects](#18-script-create-informationflow-objects)
19. [Script: Create UserInterface Objects](#19-script-create-userinterface-objects)
20. [SimTalk Language Quick Reference](#20-simtalk-language-quick-reference)
21. [Common Errors & Fixes](#21-common-errors--fixes)
22. [Class Library Paths — Quick Copy Reference](#22-class-library-paths--quick-copy-reference)

---

## 1. How to Run SimTalk Manually

There are two ways to run SimTalk scripts inside Plant Simulation without Python:

### Method A — Using the "Execute SimTalk" dialog (quickest)

1. In Plant Simulation, go to **Tools → Execute SimTalk** (or press `Ctrl+E`).
2. A dialog box opens with a text area.
3. Paste your script into the text area.
4. Click **Execute**.

> ✅ Best for: quick one-off scripts, testing, creating objects interactively.

### Method B — Creating a Method object and running it

1. Open your model frame (double-click the canvas).
2. From the class library, drag a **Method** object onto the canvas, or go to
   **Insert → New Method**.
3. Double-click the Method object to open the SimTalk editor.
4. Paste your script and close the editor.
5. Right-click the Method object → **Start**.

> ✅ Best for: reusable scripts, scripts with parameters, longer automation.

### Method C — Using the "Init" or "OnOpen" event

Place your script in the `Init` method of a Frame object so it runs
automatically when the model is opened or reset.

---

## 2. SimTalk Syntax Essentials

```simtalk
-- This is a comment

-- Variable declaration
var myName : string;
var myCount : integer;
var myValue : real;
var myFlag : boolean;
var myObject : object;

-- Assignment
myName := "Station_1";
myCount := 10;
myValue := 3.14;
myFlag := true;

-- Arithmetic
myCount := myCount + 1;
myValue := 2.5 * myCount;

-- String concatenation
myName := "Station_" + string(myCount);

-- If / else
if myCount > 5 then
    -- do something
elseif myCount = 5 then
    -- do something else
else
    -- fallback
end;

-- While loop
var i : integer;
i := 1;
while i <= 10 do
    -- loop body
    i := i + 1;
end;

-- For loop (SimTalk 2.0)
for i := 1 to 10 do
    -- loop body
end;

-- Print to event log / output window
print("Hello, Plant Simulation!");
print("Value = " + string(myCount));

-- Void check
if myObject = void then
    print("Object not found");
end;
```

---

## 3. Path & Object Reference Rules

```simtalk
-- Absolute path — always works, starts with a dot
.Models.Model.Station_1

-- Relative path — works when the method lives inside the same frame
Station_1
Station_1.capacity

-- Navigate up with parent (SimTalk 2.0)
parent.Station_1

-- Root keyword (SimTalk 2.0 only)
root.Models.Model.Station_1

-- Access a property
.Models.Model.Buffer_1.capacity
.Models.Model.Station_1.name
.Models.Model.Station_1.XPos
.Models.Model.Station_1.YPos

-- Call a method on an object
.Models.Model.Station_1.reset;
```

> ⚠️ **In Plant Simulation 25.4**, the default model frame is at:
> **`.Models.Model`**
> Older versions (PS 16–23) use **`.Models.Frame`**

---

## 4. Script: Create a Station

Paste this into **Tools → Execute SimTalk**. Creates a `Station` object
named `Station_1` at canvas position (100, 100).

```simtalk
-- ── Create a Station ────────────────────────────────────────────────────────
var station : object;

station := .MaterialFlow.Station.createObject(.Models.Model, 100, 100, "Station_1");

print("Created: " + station.name + " at (" + string(station.XPos) + ", " + string(station.YPos) + ")");
```

**For Plant Simulation 16–23** (frame is named `Frame`):

```simtalk
var station : object;
station := .MaterialFlow.Station.createObject(.Models.Frame, 100, 100, "Station_1");
print("Station created: " + station.name);
```

**If `Station` class is not available** (very old PS), use `SingleProc`:

```simtalk
var station : object;
station := .MaterialFlow.SingleProc.createObject(.Models.Model, 100, 100, "Station_1");
print("SingleProc created: " + station.name);
```

---

## 5. Script: Create a Buffer

Creates a `Buffer` object named `Buffer_1` at position (350, 100) with a
capacity of 10.

```simtalk
-- ── Create a Buffer ─────────────────────────────────────────────────────────
var buffer : object;

buffer := .MaterialFlow.Buffer.createObject(.Models.Model, 350, 100, "Buffer_1");
buffer.capacity := 10;

print("Created: " + buffer.name + "  capacity=" + string(buffer.capacity));
```

**If `Buffer` class is not available**, use `Store`:

```simtalk
var buffer : object;
buffer := .MaterialFlow.Store.createObject(.Models.Model, 350, 100, "Buffer_1");
buffer.capacity := 10;
print("Store created: " + buffer.name);
```

---

## 6. Script: Create Station + Buffer + Connect

Creates both objects and draws a **flow connector arrow** between them in
one script.

```simtalk
-- ── Create Station ───────────────────────────────────────────────────────────
var station : object;
station := .MaterialFlow.Station.createObject(.Models.Model, 100, 100, "Station_1");

-- ── Create Buffer ────────────────────────────────────────────────────────────
var buffer : object;
buffer := .MaterialFlow.Buffer.createObject(.Models.Model, 350, 100, "Buffer_1");
buffer.capacity := 10;

-- ── Connect Station → Buffer ─────────────────────────────────────────────────
-- .MaterialFlow.Connector.connect() is a CLASS-LEVEL static method.
-- Do NOT use createObject on Connector — just call connect() directly.
.MaterialFlow.Connector.connect(station, buffer);

print("Done: " + station.name + " → " + buffer.name);
```

> ✅ **Key rule:** `Connector.connect(A, B)` is called on the **class** itself,
> not on an instance. It creates the connector AND wires the flow in one call.

**With explicit connection sides** (0=Right, 1=Bottom, 2=Left, 3=Top):

```simtalk
var station : object;
var buffer  : object;

station := .MaterialFlow.Station.createObject(.Models.Model, 100, 100, "Station_1");
buffer  := .MaterialFlow.Buffer.createObject(.Models.Model, 350, 100, "Buffer_1");
buffer.capacity := 10;

-- Connect from right side of Station (0) to left side of Buffer (2)
.MaterialFlow.Connector.connect(station, buffer, 0, 2);

print("Connected with explicit sides.");
```

---

## 7. Script: Set Object Properties

After objects exist on the canvas, you can modify their properties:

```simtalk
-- ── Set capacity of an existing buffer ───────────────────────────────────────
.Models.Model.Buffer_1.capacity := 25;

-- ── Move an object to a new canvas position ──────────────────────────────────
.Models.Model.Station_1.XPos := 200;
.Models.Model.Station_1.YPos := 150;

-- ── Rename an object ─────────────────────────────────────────────────────────
.Models.Model.Station_1.name := "Assembly_Station";

-- ── Set cycle time on a station (if attribute exists) ────────────────────────
.Models.Model.Station_1.cycleTime := 30;    -- 30 time units

-- ── Set length on a length-oriented object ───────────────────────────────────
.Models.Model.Conveyor_1.Length := 5;
.Models.Model.Track_1.Length := 5;

-- ── Print current property values ────────────────────────────────────────────
print("Buffer capacity: " + string(.Models.Model.Buffer_1.capacity));
print("Station position: (" + string(.Models.Model.Station_1.XPos) + ", " + string(.Models.Model.Station_1.YPos) + ")");
```

---

## 8. Script: Delete an Object

> ⚠️ **`obj.delete` does NOT exist in SimTalk 2.0 / PS 25.x.**
> The correct method is **`obj.deleteObject`**.

```simtalk
-- ── Delete a named object (correct SimTalk 2.0 method) ───────────────────────
if .Models.Model.getObj("Station_1") /= void then
    .Models.Model.Station_1.deleteObject;
    print("Station_1 deleted.");
else
    print("Station_1 not found — nothing to delete.");
end;
```

**Delete via variable reference:**

```simtalk
var obj : object;
obj := .Models.Model.getObj("Buffer_1");
if obj /= void then
    obj.deleteObject;
    print("Buffer_1 deleted.");
end;
```

**Delete objects in a loop (Station_1 through Station_5):**

```simtalk
var obj : object;
var i   : integer;

for i := 1 to 5 do
    obj := .Models.Model.getObj("Station_" + string(i));
    if obj /= void then
        obj.deleteObject;
        print("Deleted: Station_" + string(i));
    end;
end;
```

> ⚠️ **Golden Rule:** After `deleteObject`, do NOT try to access the object again.
> The path no longer exists and any attempt to read it opens a PS error dialog.

---

## 9. Script: Source → Station → Drain Pipeline

The minimal runnable simulation: Source generates entities, Station
processes them, Drain removes them.

```
Source_1  (x=50,y=150)  →  Station_1  (x=300,y=150)  →  Drain_1  (x=550,y=150)
```

```simtalk
-- ── Create Source, Station, Drain ────────────────────────────────────────────
var src : object;
var stn : object;
var drn : object;

src := .MaterialFlow.Source.createObject(.Models.Model,  50, 150, "Source_1");
stn := .MaterialFlow.Station.createObject(.Models.Model, 300, 150, "Station_1");
drn := .MaterialFlow.Drain.createObject(.Models.Model,   550, 150, "Drain_1");

-- ── Connect Source → Station → Drain ─────────────────────────────────────────
.MaterialFlow.Connector.connect(src, stn);
.MaterialFlow.Connector.connect(stn, drn);

print("Pipeline created: Source_1 → Station_1 → Drain_1");
```

**Class name fallbacks:**

| Object | Primary class | Fallback |
|--------|-------------|----------|
| Source | `.MaterialFlow.Source` | `.MaterialFlow.EntityGenerator` |
| Drain  | `.MaterialFlow.Drain`  | `.MaterialFlow.Sink`, `.MaterialFlow.EntityExit` |

---

## 10. Script: 1 Station → 2 Equal Buffers (Split)

A Station splits output equally between two Buffers using a counter Variable
and an `exitControl` method.

```
               ┌──► Buffer_1  (x=400, y=50,  capacity=10)
Station_1 ────┤
               └──► Buffer_2  (x=400, y=250, capacity=10)
```

**Step 1 — Create objects and connect:**

```simtalk
-- Create all three objects
var s  : object;
var b1 : object;
var b2 : object;

s  := .MaterialFlow.Station.createObject(.Models.Model, 100, 150, "Station_1");
b1 := .MaterialFlow.Buffer.createObject(.Models.Model,  400,  50, "Buffer_1");
b2 := .MaterialFlow.Buffer.createObject(.Models.Model,  400, 250, "Buffer_2");
b1.capacity := 10;
b2.capacity := 10;

-- Draw both connector arrows
.MaterialFlow.Connector.connect(s, b1);
.MaterialFlow.Connector.connect(s, b2);

print("Station_1 connected to Buffer_1 and Buffer_2.");
```

**Step 2 — Create a counter Variable on the frame:**

```simtalk
-- Counter tracks which buffer gets the next entity
if .Models.Model.getObj("routeCount") = void then
    var cnt : object;
    cnt := .InformationFlow.Variable.createObject(.Models.Model, 0, 0, "routeCount");
    cnt.value := 0;
end;
print("routeCount variable created.");
```

**Step 3 — exitControl method body (paste into Station_1's exitControl):**

```simtalk
-- Paste this code into: Station_1 → Controls tab → Exit Control method
param MU : object;   -- the entity leaving the station

.Models.Model.routeCount.value := .Models.Model.routeCount.value + 1;

if (.Models.Model.routeCount.value mod 2) = 1 then
    MU.moveTo(.Models.Model.Buffer_1);   -- odd entities → Buffer_1
else
    MU.moveTo(.Models.Model.Buffer_2);   -- even entities → Buffer_2
end;
```

> This produces a perfect **50/50 alternating split** — every other entity
> goes to a different buffer.

---

## 11. Script: Read & Print Object Info

```simtalk
-- ── Print info about an existing object ──────────────────────────────────────
var s : object;
s := .Models.Model.Station_1;

if s = void then
    print("Station_1 does not exist.");
else
    print("Name     : " + s.name);
    print("Position : (" + string(s.XPos) + ", " + string(s.YPos) + ")");
    print("Class    : " + s.className);
end;
```

---

## 12. Script: Create Multiple Stations in a Row

Creates 5 stations spaced 200 pixels apart horizontally.

```simtalk
-- ── Create 5 stations in a horizontal row ────────────────────────────────────
var i       : integer;
var station : object;
var xPos    : integer;
var spacing : integer;

spacing := 200;   -- pixels between station centres

for i := 1 to 5 do
    xPos := 100 + (i - 1) * spacing;
    station := .MaterialFlow.Station.createObject(
        .Models.Model,
        xPos, 100,
        "Station_" + string(i)
    );
    print("Created Station_" + string(i) + " at x=" + string(xPos));
end;
```

---

## 13. Script: Create a Full Mini Production Line

Creates **3 Stations** and **2 Buffers** alternating, then connects them all
in a chain:

```
Station_1 → Buffer_1 → Station_2 → Buffer_2 → Station_3
```

```simtalk
-- ── Full mini production line ────────────────────────────────────────────────

var s1 : object;   -- Station 1
var b1 : object;   -- Buffer 1
var s2 : object;   -- Station 2
var b2 : object;   -- Buffer 2
var s3 : object;   -- Station 3

-- ── Create objects ───────────────────────────────────────────────────────────
s1 := .MaterialFlow.Station.createObject(.Models.Model,  50, 150, "Station_1");
b1 := .MaterialFlow.Buffer.createObject (.Models.Model, 250, 150, "Buffer_1");
s2 := .MaterialFlow.Station.createObject(.Models.Model, 450, 150, "Station_2");
b2 := .MaterialFlow.Buffer.createObject (.Models.Model, 650, 150, "Buffer_2");
s3 := .MaterialFlow.Station.createObject(.Models.Model, 850, 150, "Station_3");

-- ── Set buffer capacities ────────────────────────────────────────────────────
b1.capacity := 10;
b2.capacity := 10;

-- ── Connect in sequence ──────────────────────────────────────────────────────
.MaterialFlow.Connector.connect(s1, b1);   -- Station_1 → Buffer_1
.MaterialFlow.Connector.connect(b1, s2);   -- Buffer_1  → Station_2
.MaterialFlow.Connector.connect(s2, b2);   -- Station_2 → Buffer_2
.MaterialFlow.Connector.connect(b2, s3);   -- Buffer_2  → Station_3

print("Production line created:");
print("  Station_1 → Buffer_1 → Station_2 → Buffer_2 → Station_3");
```

---

## 14. Script: Create a Track and an AGV (Transporter)

Creates a Track named `Track_1` at `(650, 150)` with a length of `5` meters,
and instantiates an AGV named `AGV_1` on it.

```simtalk
-- ── Create a Track ──────────────────────────────────────────────────────────
var track : object;
track := .MaterialFlow.Track.createObject(.Models.Model, 650, 150, "Track_1");
track.Length := 5;

-- ── Create an AGV (Transporter) on the Track ───────────────────────────────
-- Mobile units (MUs) like Transporters live in the .MUs class library.
-- We instantiate them using the `.create(container)` method of the MU class:
var agv : object;
agv := .MUs.Transporter.create(track);
if agv /= void then
    agv.name := "AGV_1";
end;

print("Created Track_1 and AGV_1 on it.");
```

> ⚠️ **CRITICAL:** The AGV must be created on the **Track object**, not on the
> Frame. Use the `.create()` method with the track reference or absolute path.

---

## 15. Script: Create All MaterialFlow Objects

Creates the complete set of MaterialFlow objects in a grid layout.

```simtalk
-- Row 1: Frame, ParallelStation, AssemblyStation, DismantleStation, PickAndPlace
var f1 : object;
f1 := .MaterialFlow.Frame.createObject(.Models.Model, 100, 100, "Frame_1");

var ps1 : object;
ps1 := .MaterialFlow.ParallelStation.createObject(.Models.Model, 300, 100, "ParallelStation_1");

var as1 : object;
as1 := .MaterialFlow.AssemblyStation.createObject(.Models.Model, 500, 100, "AssemblyStation_1");

var ds1 : object;
ds1 := .MaterialFlow.DismantleStation.createObject(.Models.Model, 700, 100, "DismantleStation_1");

var pp1 : object;
pp1 := .MaterialFlow.PickAndPlace.createObject(.Models.Model, 900, 100, "PickAndPlace_1");

-- Row 2: Store, Sorter, Conveyor, AngularConverter, Turntable
var st1 : object;
st1 := .MaterialFlow.Store.createObject(.Models.Model, 100, 250, "Store_1");

var so1 : object;
so1 := .MaterialFlow.Sorter.createObject(.Models.Model, 300, 250, "Sorter_1");

var cv1 : object;
cv1 := .MaterialFlow.Conveyor.createObject(.Models.Model, 500, 250, "Conveyor_1");

var ac1 : object;
ac1 := .MaterialFlow.AngularConverter.createObject(.Models.Model, 700, 250, "AngularConverter_1");

var tt1 : object;
tt1 := .MaterialFlow.Turntable.createObject(.Models.Model, 900, 250, "Turntable_1");

-- Row 3: Turnplate, Track, TwoLaneTrack, FlowControl, Cycle
var tp1 : object;
tp1 := .MaterialFlow.Turnplate.createObject(.Models.Model, 100, 400, "Turnplate_1");

var tr1 : object;
tr1 := .MaterialFlow.Track.createObject(.Models.Model, 300, 400, "Track_1");

var tlt1 : object;
tlt1 := .MaterialFlow.TwoLaneTrack.createObject(.Models.Model, 500, 400, "TwoLaneTrack_1");

var fc1 : object;
fc1 := .MaterialFlow.FlowControl.createObject(.Models.Model, 700, 400, "FlowControl_1");

var cy1 : object;
cy1 := .MaterialFlow.Cycle.createObject(.Models.Model, 900, 400, "Cycle_1");

print("All MaterialFlow objects created.");
```

---

## 16. Script: Create Fluids Pipeline

Creates a connected fluid simulation: FluidSource → Pipe → Tank → Pipe → Portioner → Drain

```simtalk
-- ── Create connected fluid pipeline ─────────────────────────────────────────

var fsrc : object;
var p1   : object;
var tank : object;
var p2   : object;
var port : object;
var drn  : object;

fsrc := .Fluids.FluidSource.createObject(.Models.Model,  50, 150, "FluidSource_1");
p1   := .Fluids.Pipe.createObject       (.Models.Model, 150, 150, "Pipe_1");
tank := .Fluids.Tank.createObject       (.Models.Model, 250, 150, "Tank_1");
p2   := .Fluids.Pipe.createObject       (.Models.Model, 350, 150, "Pipe_2");
port := .Fluids.Portioner.createObject  (.Models.Model, 450, 150, "Portioner_1");
drn  := .MaterialFlow.Drain.createObject(.Models.Model, 550, 150, "Drain_1");

-- Set pipe lengths
p1.Length := 5;
p2.Length := 5;

-- Connect the pipeline
.MaterialFlow.Connector.connect(fsrc, p1);
.MaterialFlow.Connector.connect(p1, tank);
.MaterialFlow.Connector.connect(tank, p2);
.MaterialFlow.Connector.connect(p2, port);
.MaterialFlow.Connector.connect(port, drn);

-- Auxiliary objects (not connected to main pipeline)
var deport  : object;
var mixer   : object;
var cmixer  : object;
var patch   : object;
var mtable  : object;

deport := .Fluids.DePortioner.createObject   (.Models.Model,  50, 250, "DePortioner_1");
mixer  := .Fluids.Mixer.createObject         (.Models.Model, 150, 250, "Mixer_1");
cmixer := .Fluids.ContinuousMixer.createObject(.Models.Model, 250, 250, "ContinuousMixer_1");
patch  := .Fluids.PatchMatrix.createObject   (.Models.Model, 350, 250, "PatchMatrix_1");
mtable := .Fluids.MaterialsTable.createObject(.Models.Model, 450, 250, "MaterialsTable_1");

print("Fluid simulation created and connected.");
```

---

## 17. Script: Create Resources Objects

Creates Resources objects. Note that Workers are created inside a WorkerPool
using `.create()`, not `createObject()`.

```simtalk
-- ── Row 1: Workplace, Footpath, WorkerPool, Exporter, Broker ─────────────────
var wp1 : object;
wp1 := .Resources.Workplace.createObject(.Models.Model, 100, 100, "Workplace_1");

var fp1 : object;
fp1 := .Resources.FootPath.createObject(.Models.Model, 300, 100, "Footpath_1");
fp1.Length := 5;

var pool1 : object;
pool1 := .Resources.WorkerPool.createObject(.Models.Model, 500, 100, "WorkerPool_1");

var exp1 : object;
exp1 := .Resources.Exporter.createObject(.Models.Model, 700, 100, "Exporter_1");

var brk1 : object;
brk1 := .Resources.Broker.createObject(.Models.Model, 900, 100, "Broker_1");

-- ── Row 2: AGVPool, Marker, ShiftCalendar, LockoutZone ───────────────────────
var agvpool1 : object;
agvpool1 := .Resources.AGVPool.createObject(.Models.Model, 100, 250, "AGVPool_1");

var mrk1 : object;
mrk1 := .Resources.Marker.createObject(.Models.Model, 300, 250, "Marker_1");

var sc1 : object;
sc1 := .Resources.ShiftCalendar.createObject(.Models.Model, 500, 250, "ShiftCalendar_1");

var lz1 : object;
lz1 := .Resources.LockoutZone.createObject(.Models.Model, 700, 250, "LockoutZone_1");

-- ── Create Worker INSIDE WorkerPool (use .create(), not .createObject()) ─────
-- Workers are Mobile Units and must be placed inside a WorkerPool container.
var w1 : object;
w1 := .Resources.Worker.create(.Models.Model.WorkerPool_1);
if w1 /= void then
    w1.name := "Worker_1";
    print("Worker_1 created in WorkerPool_1.");
else
    print("Failed to create Worker_1.");
end;

print("All Resources objects created.");
```

---

## 18. Script: Create InformationFlow Objects

> ⚠️ **CRITICAL:** `Method` and `Variable` classes cannot be used directly
> in `createObject`. You must wrap them with `str_to_obj()`.
> Without this, you get: "A 'void' cannot accept the method 'createObject'."

```simtalk
-- ── Row 1: Method, Variable, DataTable, DataList ─────────────────────────────

-- Method and Variable MUST use str_to_obj() wrapper
var meth1 : object;
meth1 := str_to_obj(".InformationFlow.Method").createObject(.Models.Model, 100, 100, "Method_1");

var var1 : object;
var1 := str_to_obj(".InformationFlow.Variable").createObject(.Models.Model, 300, 100, "Variable_1");

var dt1 : object;
dt1 := .InformationFlow.DataTable.createObject(.Models.Model, 500, 100, "DataTable_1");

var dl1 : object;
dl1 := .InformationFlow.DataList.createObject(.Models.Model, 700, 100, "DataList_1");

-- ── Row 2: DataStack, DataQueue, TimeSequence, Trigger ───────────────────────
var ds1 : object;
ds1 := .InformationFlow.DataStack.createObject(.Models.Model, 100, 250, "DataStack_1");

var dq1 : object;
dq1 := .InformationFlow.DataQueue.createObject(.Models.Model, 300, 250, "DataQueue_1");

var ts1 : object;
ts1 := .InformationFlow.TimeSequence.createObject(.Models.Model, 500, 250, "TimeSequence_1");

var trig1 : object;
trig1 := .InformationFlow.Trigger.createObject(.Models.Model, 700, 250, "Trigger_1");

-- ── Row 3: Generator, AttributeExplorer, FileLink, FileInterface ──────────────
var gen1 : object;
gen1 := .InformationFlow.Generator.createObject(.Models.Model, 100, 400, "Generator_1");

var ae1 : object;
ae1 := .InformationFlow.AttributeExplorer.createObject(.Models.Model, 300, 400, "AttributeExplorer_1");

var fl1 : object;
fl1 := .InformationFlow.FileLink.createObject(.Models.Model, 500, 400, "FileLink_1");

var fi1 : object;
fi1 := .InformationFlow.FileInterface.createObject(.Models.Model, 700, 400, "FileInterface_1");

print("All InformationFlow objects created.");
```

---

## 19. Script: Create UserInterface Objects

```simtalk
-- ── Row 1: Comment, Display, Chart, SankeyDiagram ────────────────────────────
var cm1 : object;
cm1 := str_to_obj(".UserInterface.Comment").createObject(.Models.Model, 100, 100, "Comment_1");

var dp1 : object;
dp1 := str_to_obj(".UserInterface.Display").createObject(.Models.Model, 300, 100, "Display_1");

var ch1 : object;
ch1 := str_to_obj(".UserInterface.Chart").createObject(.Models.Model, 500, 100, "Chart_1");

var sk1 : object;
sk1 := str_to_obj(".UserInterface.SankeyDiagram").createObject(.Models.Model, 700, 100, "SankeyDiagram_1");

-- ── Row 2: CostAnalyzer, HtmlReport, Dialog, Checkbox ────────────────────────
var ca1 : object;
ca1 := str_to_obj(".UserInterface.CostAnalyzer").createObject(.Models.Model, 100, 250, "CostAnalyzer_1");

var hr1 : object;
hr1 := str_to_obj(".UserInterface.HtmlReport").createObject(.Models.Model, 300, 250, "HtmlReport_1");

var dlg1 : object;
dlg1 := str_to_obj(".UserInterface.Dialog").createObject(.Models.Model, 500, 250, "Dialog_1");

var cb1 : object;
cb1 := str_to_obj(".UserInterface.Checkbox").createObject(.Models.Model, 700, 250, "Checkbox_1");

-- ── Row 3: Button, DropDownList ──────────────────────────────────────────────
var btn1 : object;
btn1 := str_to_obj(".UserInterface.Button").createObject(.Models.Model, 100, 400, "Button_1");

var ddl1 : object;
ddl1 := str_to_obj(".UserInterface.DropDownList").createObject(.Models.Model, 300, 400, "DropDownList_1");

print("All UserInterface objects created.");
```

> ℹ️ **Toolbar** is not instantiable as a canvas-level object. It represents
> a toolbox UI definition in the Plant Simulation library and should be omitted.

---

## 20. SimTalk Language Quick Reference

### Data Types

| Type | Example | Notes |
|------|---------|-------|
| `integer` | `var i : integer; i := 5;` | Whole numbers |
| `real` | `var r : real; r := 3.14;` | Decimal numbers |
| `string` | `var s : string; s := "hello";` | Text |
| `boolean` | `var b : boolean; b := true;` | `true` / `false` |
| `object` | `var o : object;` | Reference to any PS object |
| `time` | `var t : time; t := 60s;` | Simulation time |

### Operators

| Category | Operators |
|----------|-----------| 
| Arithmetic | `+` `-` `*` `/` `mod` |
| Comparison | `=` `/=` `<` `>` `<=` `>=` |
| Logical | `and` `or` `not` |
| Assignment | `:=` |
| String concat | `+` |

### Type Conversion Functions

```simtalk
string(42)          -- integer → string  → "42"
string(3.14)        -- real → string
integer("42")       -- string → integer
real("3.14")        -- string → real
str_to_obj(".Some.Path")  -- string → object reference (forces class resolution!)
```

### Useful Built-in Functions

```simtalk
-- Print to output log
print("message");

-- Absolute value
abs(-5)             -- → 5

-- Round / floor / ceiling
round(3.7)          -- → 4
floor(3.7)          -- → 3
ceil(3.2)           -- → 4

-- Random number (uniform)
uniform(1.0, 10.0)  -- random real between 1 and 10

-- Wait / delay (inside a method, pauses execution)
wait(30s);          -- wait 30 simulation seconds

-- Force object resolution from string path (critical for Method/Variable)
str_to_obj(".InformationFlow.Method")   -- returns the Method class object
```

### Object Methods

```simtalk
obj.name            -- get name (string)
obj.className       -- get class name (string)
obj.XPos            -- get/set X canvas position
obj.YPos            -- get/set Y canvas position
obj.deleteObject    -- remove object from model (SimTalk 2.0) ✅
-- obj.delete       -- SimTalk 1.x ONLY — does NOT work in PS 25.x ❌
obj.isA(.MaterialFlow.Station)   -- type check (boolean)
obj.getObj("name")  -- find child by name (returns object or void)
obj.create(parent)  -- create a MU instance inside a container (Worker/Transporter)
```

### `createObject` Syntax

```simtalk
<ClassPath>.createObject(<DestFrame>, <XPos>, <YPos>, "<Name>")
```

```simtalk
-- Standard creation
var s : object;
s := .MaterialFlow.Station.createObject(.Models.Model, 100, 100, "MyStation");

-- For classes that need str_to_obj (Method, Variable, UserInterface)
var m : object;
m := str_to_obj(".InformationFlow.Method").createObject(.Models.Model, 100, 100, "MyMethod");
```

### `Connector.connect` Syntax

```simtalk
-- Basic (PS connects from nearest sides automatically)
.MaterialFlow.Connector.connect(objectA, objectB);

-- With explicit sides (0=Right, 1=Bottom, 2=Left, 3=Top)
.MaterialFlow.Connector.connect(objectA, objectB, sideA, sideB);
```

---

## 21. Common Errors & Fixes

| Error message | Cause | Fix |
|---------------|-------|-----|
| `Unknown identifier 'Frame'` | Frame named `Model` in PS 24–25 | Use `.Models.Model` instead of `.Models.Frame` |
| `Unknown identifier 'Model'` | Frame named `Frame` in PS 16–23 | Use `.Models.Frame` instead of `.Models.Model` |
| `Unknown identifier 'successor'` | `Station` class doesn't have this attribute | Use `.MaterialFlow.Connector.connect(a, b)` |
| `Cannot create object` on `Connector` | `Connector` is not instantiated via `createObject` | Call `connect()` directly on the class |
| `Unknown identifier 'numObjects'` | `numObjects` not available as a direct path attribute | Use `getObj()` to check by name instead |
| `Unknown identifier 'capacity'` | Wrong attribute name for buffer type | Try `maxContent`, `size`, or `bufferSize` |
| `Unknown identifier 'delete'` | `obj.delete` removed in SimTalk 2.0 / PS 25.x | Use `obj.deleteObject` instead |
| `Unknown identifier 'routingStrategy'` | No routing attribute on `Station` in PS 25.x | Use exitControl method with counter Variable for alternating routing |
| Script runs but nothing appears | Objects created at x=0, y=0 (off-screen or overlapping) | Set explicit `XPos`/`YPos` values |
| Objects created but no arrow drawn | Used `successor` instead of `Connector.connect()` | Replace with `.MaterialFlow.Connector.connect(a, b)` |
| `A 'void' cannot accept the method 'createObject'` | `.InformationFlow.Method` evaluates to void directly | Use `str_to_obj(".InformationFlow.Method").createObject(...)` |
| `A 'integer' cannot accept the method 'createObject'` | `.InformationFlow.Variable` evaluates to integer type directly | Use `str_to_obj(".InformationFlow.Variable").createObject(...)` |
| `Argument 1 is neither a Frame nor a Folder` | AGV `createObject` given a Track's length value or wrong arg | Create AGV using `createObject(track_object, ...)` where first arg is the Track |
| `You may only create new objects in a folder or Frame` | MU placed on wrong parent (not a Track or WorkerPool) | Use the correct container: Track for AGV, WorkerPool for Worker |

---

## 22. Class Library Paths — Quick Copy Reference

```simtalk
-- ── MaterialFlow: Stations ───────────────────────────────────────────────────
.MaterialFlow.Station           -- PS 16+  (recommended)
.MaterialFlow.SingleProc        -- All versions (classic)
.MaterialFlow.ParallelStation   -- Parallel processing
.MaterialFlow.AssemblyStation   -- Assembly
.MaterialFlow.DismantleStation  -- Dismantle
.MaterialFlow.PickAndPlace      -- Pick and place

-- ── MaterialFlow: Buffers / Storage ─────────────────────────────────────────
.MaterialFlow.Buffer            -- PS 16+  (recommended)
.MaterialFlow.Store             -- Classic
.MaterialFlow.PlaceBuffer       -- Mid versions

-- ── MaterialFlow: Sources / Drains ──────────────────────────────────────────
.MaterialFlow.Source            -- PS 16+  (recommended)
.MaterialFlow.EntityGenerator   -- Fallback
.MaterialFlow.Drain             -- PS 16+  (recommended)
.MaterialFlow.Sink              -- Fallback
.MaterialFlow.EntityExit        -- Fallback 2

-- ── MaterialFlow: Conveyors / Tracks ────────────────────────────────────────
.MaterialFlow.Conveyor          -- Conveyor (length-oriented)
.MaterialFlow.Track             -- AGV track (length-oriented)
.MaterialFlow.TwoLaneTrack      -- Dual-lane AGV track
.MaterialFlow.Line              -- Fallback track/conveyor

-- ── MaterialFlow: Routing / Special ─────────────────────────────────────────
.MaterialFlow.Connector         -- PS 16+ (static connect() only)
.MaterialFlow.Frame             -- Sub-frame container
.MaterialFlow.Sorter            -- Sorting station
.MaterialFlow.AngularConverter  -- Angular direction converter
.MaterialFlow.Turntable         -- Rotating turntable
.MaterialFlow.Turnplate         -- Rotating turnplate
.MaterialFlow.FlowControl       -- Flow control station
.MaterialFlow.Cycle             -- Cycle element

-- ── MUs (Mobile Units / AGVs) ────────────────────────────────────────────────
-- MUST be created on a Track, NOT on a Frame!
.MUs.Transporter                -- AGV transporter (recommended)
.MUs.AGV                        -- Fallback AGV class

-- ── Fluids ───────────────────────────────────────────────────────────────────
.Fluids.Pipe                    -- Fluid pipe (length-oriented)
.Fluids.FluidSource             -- Fluid source
.Fluids.FluidDrain              -- Fluid drain/sink
.Fluids.Tank                    -- Fluid tank
.Fluids.Mixer                   -- Fluid mixer
.Fluids.ContinuousMixer         -- Continuous mixer
.Fluids.Portioner               -- Fluid portioner (continuous → discrete)
.Fluids.DePortioner             -- Fluid de-portioner (discrete → continuous)
.Fluids.PatchMatrix             -- Pipe patch matrix
.Fluids.MaterialsTable          -- Fluid materials table

-- ── Resources ────────────────────────────────────────────────────────────────
.Resources.Workplace            -- Worker workplace
.Resources.FootPath             -- Worker path (length-oriented)
.Resources.WorkerPool           -- Worker container
.Resources.Worker               -- Worker MU — use .create(pool) NOT createObject!
.Resources.Exporter             -- Resource exporter
.Resources.Broker               -- Resource broker
.Resources.AGVPool              -- AGV container pool
.Resources.Marker               -- Marker
.Resources.ShiftCalendar        -- Shift schedule
.Resources.LockoutZone          -- Worker lockout zone

-- ── InformationFlow ──────────────────────────────────────────────────────────
-- !! Method and Variable need str_to_obj() wrapper !!
str_to_obj(".InformationFlow.Method")    -- Method object
str_to_obj(".InformationFlow.Variable")  -- Variable object
.InformationFlow.DataTable      -- Data table
.InformationFlow.DataList       -- Data list (card file)
.InformationFlow.DataStack      -- LIFO stack
.InformationFlow.DataQueue      -- FIFO queue
.InformationFlow.TimeSequence   -- Time sequence
.InformationFlow.Trigger        -- Event trigger
.InformationFlow.Generator      -- Event generator
.InformationFlow.AttributeExplorer  -- Attribute inspector
.InformationFlow.FileLink       -- File link
.InformationFlow.FileInterface  -- File interface

-- ── UserInterface ────────────────────────────────────────────────────────────
-- Best practice: use str_to_obj() for all UserInterface classes
str_to_obj(".UserInterface.Comment")
str_to_obj(".UserInterface.Display")
str_to_obj(".UserInterface.Chart")
str_to_obj(".UserInterface.SankeyDiagram")
str_to_obj(".UserInterface.CostAnalyzer")
str_to_obj(".UserInterface.HtmlReport")
str_to_obj(".UserInterface.Dialog")
str_to_obj(".UserInterface.Checkbox")
str_to_obj(".UserInterface.Button")
str_to_obj(".UserInterface.DropDownList")
-- NOTE: Toolbar is NOT a canvas-level instantiable object — skip it

-- ── Frame paths ──────────────────────────────────────────────────────────────
.Models.Model                   -- PS 24–25  ✅ this project
.Models.Frame                   -- PS 16–23
```

---

*SimTalk 2.0 · Plant Simulation 25.4 · English installation*
