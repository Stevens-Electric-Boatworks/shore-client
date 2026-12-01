"use client";

import { useEffect, useState } from "react";
import { clearInterval } from "timers";
import { useStore } from "@/store";

export const StatusBar = () => {
  const { alarms, ws, latencies, can_bus_state, data } = useStore();

  const [isFailed, setIsFailed] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);

  useEffect(() => {
    if (ws) {
      setIsConnecting(ws.readyState === WebSocket.OPEN);

      ws.addEventListener("open", () => {
        setIsFailed(false);
        setIsConnecting(false);
      });

      ws.addEventListener("error", () => {
        setIsFailed(false);
        setIsConnecting(true);
      });

      ws.addEventListener("close", () => {
        setIsFailed(false);
        setIsConnecting(true);
      });
    }
  }, [ws]);

  useEffect(() => {
    const handle = setInterval(() => {});
    return () => clearInterval(handle);
  }, []);

  const isError = alarms.filter((e) => e.type === "ERROR").length > 0;

  const dark_green = "from-purple-200 to-purple-500 text-black";
  const green = "from-lime-200 to-lime-500 text-black";
  const blue = "from-blue-300 to-indigo-600 text-white border-black";
  const red = "from-red-300 to-red-600 text-white border-black";
  const grey = "from-gray-200 to-gray-400 text-black";
  const yellow = "from-yellow-100 to-yellow-300 text-black";

  const latestTimeDelta =
    Date.now() - (data.get("boat_time")?.timestamp.getTime() || 0);

  const connectionColor = () => {
    if (isFailed) return red;
    if (isConnecting) return yellow;
    if ((latencies[0]?.value || 0) > 1000) return yellow;

    return green;
  };

  const can_bus_color = () => {
    if (isConnecting || isFailed || latestTimeDelta > 5000) return grey;
    if (can_bus_state == 0) return red;
    if (can_bus_state == 1) return green;
    if (can_bus_state == 2) return blue;
    return grey;
  };

  const can_connection_state = () => {
    if (isConnecting || isFailed || latestTimeDelta > 5000)
      return "CAN BUS UNAVAIL";
    if (can_bus_state == 0) return "CAN BUS OFFLINE";
    if (can_bus_state == 1) return "CAN BUS OK";
    if (can_bus_state == 2) return "CAN BUS TEST";

    return "CAN BUS UNAVAIL";
  };

  const which_boat_color = () => {
    if (isConnecting || isFailed || latestTimeDelta > 5000) return grey;
    if (data.get("boat_type")?.value === "unmanned") return dark_green;
    if (data.get("boat_type")?.value === "manned") return dark_green;
    return red;
  };

  const which_boat_state = () => {
    if (isConnecting || isFailed || latestTimeDelta > 5000) return "OFFLINE";
    if (data.get("boat_type")?.value === "unmanned") return "UNMANNED BOAT";
    if (data.get("boat_type")?.value === "manned") return "MANNED BOAT";
    return "UNKNOWN BOAT";
  };

  const connectionText = () => {
    if (isConnecting) return "CONNECTING";
    if (isFailed) return "CONNECTION ERR";
    return "CONNECTION OK";
  };

  const systemStatus = () => {
    if (can_bus_state < 0 || latestTimeDelta > 5000) return "SYSTEMS UNAVAIL";
    if (isError) return "ACTIVE ALARMS";
    return "SYSTEMS OK";
  };

  const systemStatusColor = () => {
    if (can_bus_state < 0 || latestTimeDelta > 5000) return grey;
    if (isError) return red;
    return green;
  };

  const timeString = () => {
    if (!data.get("boat_time") || latestTimeDelta > 5000)
      return new Date().toLocaleString();
    const boatTime = new Date(data.get("boat_time")?.value);
    return boatTime.toLocaleString();
  };

  const timeColor = () => {
    if (!data.get("boat_time") || latestTimeDelta > 5000) return grey;
    if (latestTimeDelta > 1500) return yellow;
    if (data.get("boat_time")?.replay) return blue;
    return green;
  };

  return (
    <div className="text-sm md:text-base flex px-2 border-b-1 shadow-md bg-gradient-to-b from-blue-100 to-blue-300">
      <div className="lg:flex hidden">
        <p>SIT Electric Boatworks</p>
      </div>

      <div className="flex flex-1/2 justify-center gap-2">
        <div className={`bg-linear-to-b px-2 border-x ${which_boat_color()}`}>
          <p className="">{which_boat_state()}</p>
        </div>
        <div className={`bg-linear-to-b px-2 border-x ${can_bus_color()}`}>
          <p className="">{can_connection_state()}</p>
        </div>

        <div
          className={`border-black px-2 border-x bg-linear-to-b ${systemStatusColor()}`}
        >
          <p>{systemStatus()}</p>
        </div>

        <div
          className={`px-2 border-x bg-linear-to-b  border-black ${connectionColor()}`}
        >
          <p>
            {connectionText()}{" "}
            {!isConnecting && !isFailed && latencies[0]
              ? `[${latencies[0].value} ms]`
              : ""}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <div className={`border-x px-2 bg-linear-to-b ${timeColor()}`}>
          <p suppressHydrationWarning>{timeString()}</p>
        </div>
      </div>
    </div>
  );
};
