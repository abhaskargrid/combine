"""
agents.py – Plant model reference data.

PLANT_MODEL holds the hardcoded JSON representation of the manufacturing plant.
This will be replaced by a dynamic agent response once the agent pipeline is wired in.
"""

PLANT_MODEL = {
    "nodes": [
        {
            "name": "Source",
            "label": "Source",
            "inter_arrival_time": 30
        },
        {
            "name": "Station_1",
            "label": "Station",
            "cycle_time": 30,
            "role": "assembly"
        },
        {
            "name": "Station_2",
            "label": "Station",
            "cycle_time": 30,
            "role": "assembly"
        },
        {
            "name": "Station_3",
            "label": "Station",
            "cycle_time": 30,
            "role": "assembly"
        },
        {
            "name": "Drain",
            "label": "Sink"
        },
        {
            "name": "Buffer_Station_1_Station_2",
            "label": "Buffer",
            "capacity": 10,
            "strategy": "FIFO"
        },
        {
            "name": "Buffer_Station_2_Station_3",
            "label": "Buffer",
            "capacity": 10,
            "strategy": "FIFO"
        },
        {
            "name": "New_Buffer_Station_2_Station_3",
            "label": "Station"
        }
    ],
    "relationships": [
        # {"from": "Source", "to": "Station_1", "type": "CONNECTED_TO"},
        # {"from": "Station_1", "to": "Buffer_Station_1_Station_2", "type": "CONNECTED_TO"},
        # {"from": "Buffer_Station_1_Station_2", "to": "Station_2", "type": "CONNECTED_TO"},
        # {"from": "Station_2", "to": "Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        # {"from": "Buffer_Station_2_Station_3", "to": "New_Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        # {"from": "New_Buffer_Station_2_Station_3", "to": "Station_3", "type": "CONNECTED_TO"},
        # {"from": "Station_3", "to": "Drain", "type": "CONNECTED_TO"}


        {"from": "Source", "to": "Station_1", "type": "CONNECTED_TO"},
        {"from": "Station_1", "to": "Buffer_Station_1_Station_2", "type": "CONNECTED_TO"},
        {"from": "Buffer_Station_1_Station_2", "to": "Station_2", "type": "CONNECTED_TO"},
        {"from": "Buffer_Station_1_Station_2", "to": "Station_3", "type": "CONNECTED_TO"},
        {"from": "Station_2", "to": "Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        {"from": "Station_3", "to": "New_Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        {"from": "Buffer_Station_2_Station_3", "to": "Drain", "type": "CONNECTED_TO"},
        {"from": "New_Buffer_Station_2_Station_3", "to": "Drain", "type": "CONNECTED_TO"}
        

        # {"from": "Source", "to": "Station_1", "type": "CONNECTED_TO"},
        # {"from": "Station_1", "to": "Buffer_Station_1_Station_2", "type": "CONNECTED_TO"},
        # {"from": "Buffer_Station_1_Station_2", "to": "Station_2", "type": "CONNECTED_TO"},
        # {"from": "Station_2", "to": "Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        # {"from": "Buffer_Station_2_Station_3", "to": "Station_3", "type": "CONNECTED_TO"},
        # {"from": "Station_3", "to": "Drain", "type": "CONNECTED_TO"},
        # {"from": "Station_2", "to": "New_Buffer_Station_2_Station_3", "type": "CONNECTED_TO"},
        # {"from": "New_Buffer_Station_2_Station_3", "to": "Station_3", "type": "CONNECTED_TO"}
    ]
}

SIMTALK_CODE = """// Auto-generated SimTalk snippet
param event: string
is
    station: object;
do
     "Event triggered: ", event;
    for station in root.Objects loop
        if station.internalClassName = "Station" then
            print "Station_name: ", station.Name;
        end;
    next;
end;
"""