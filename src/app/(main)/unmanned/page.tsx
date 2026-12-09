"use client";

import { Gauge } from "@/components/ui/gauge";
import { LinearGauge } from "@/components/ui/linear-gauge";
import { NumberGauge } from "@/components/ui/number-gauge";
import { HeadingIndicator } from "@/components/ui/heading-indicator";
import { useStore } from "@/store";
import { Map } from "@/components/map-view";
import { MotorState } from "@/components/motor-state";
import { CellBars } from "@/components/ui/cell-bars";
import { Mode, OperationMode } from "@/components/gnss-status";
import { MotorCurrentLimit } from "@/components/motor-current-limit";
import AttitudeIndicator from "@/components/ui/attitute-inidicator";
import SpeedTape from "@/components/ui/speed-tape";
import YawTape from "@/components/ui/yaw-tape";

export default function Home() {
  const data = useStore((s) => s.data);
  console.log(data.get("boat_type"));
  if(data.get("boat_type")?.value === "manned") {
    return (
    <div className="flex flex-col w-full h-full items-center justify-center">
      <div className="bg-red-200 border p-2">
        <p className="font-bold text-2xl items-center">Wrong Boat Selected</p>
        <h2>The connected boat is the <b>MANNED</b> boat</h2>
      </div>
    </div>
  );
  }
  return (
    <div className="flex gap-2 justify-center items-center h-full">
      <div className="flex flex-col p-2 gap-2 border items-center bg-white">
        <div className="flex flex-row w-full">
          <SpeedTape
          speed={data.get("gps.speed")?.value}/>
           <AttitudeIndicator
           pitch={-data.get("imu.pitch")?.value}
           roll={data.get("imu.roll")?.value}
           size={280}
           />
        </div>
        <YawTape heading={data.get("imu.yaw")?.value}></YawTape>
        <div className="flex items-center gap-2 w-full">
            <Map></Map>
          </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex p-2 gap-2 border bg-white items-center">
          <div className="flex items-center gap-2 w-full">
            <CellBars bars={data.get("cell.bars")?.value} />
            <p>
              {data.get("cell.network")?.value}{" "}
              {data.get("cell.technology")?.value}
            </p>

            <div className="ml-auto flex items-center gap-2">
              <Mode data={data.get("sat_mode.mode")} />
              <OperationMode data={data.get("sat_mode.op_mode")} />
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex p-2 gap-2 border bg-white">
            <div className="flex flex-col gap-2">
              <Gauge
                data={data.get("bms.pack_voltage_raw")}
                label="VBAT"
                size={150}
                low={40}
                high={60}
                suffix="V"
                staleDelay={5000}
                precision={1}
              />
              <Gauge
                data={data.get("bms.pack_current_raw")}
                label="BAT AMPS"
                size={150}
                suffix="A"
                danger={500}
                high={750}
                staleDelay={5000}
              />
              <Gauge
                data={data.get("")}
                label="TEMP BAT"
                size={150}
                suffix="°"
              />
            </div>

            <LinearGauge
              data={data.get("bms.soc_percent")}
              label="BAT %"
              suffix="%"
              thickness={30}
              dangerLow={20}
              precision={1}
            />

            <div className="flex flex-col gap-2">
              <Gauge
                data={data.get("booster_temp")}
                label="BOOSTER TEMP"
                suffix="°"
                size={150}
              />
              <Gauge
                data={data.get("")}
                label="BMS TEMP"
                suffix="°"
                size={150}
              />
              <Gauge
                data={data.get("")}
                label="BAT COMP TEMP"
                suffix="°"
                size={150}
              />
            </div>
          </div>
        </div>

        <div className="flex p-2 gap-2 border bg-white items-center">
          <div className="w-full">
            <LinearGauge
              label="COOLING TEMP"
              direction="horizontal"
              data={data.get("cooling_temp")}
              dangerHigh={40.0}
              low={0}
              high={100}
              suffix="°"
              precision={1}
              thickness={20}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
