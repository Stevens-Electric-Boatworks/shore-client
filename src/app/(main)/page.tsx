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
import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col w-full h-full items-center justify-center gap-4">
      <div className="border bg-white flex flex-col items-center gap-4 p-4">
        <p className="font-bold text-4xl">Stevens Electric Boatworks</p>
        <p className="text-2xl">Please select the boat you are connecting to</p>
 
        <div className="flex gap-4 w-full">
          <Link
            href="/manned"
            className="flex-1 flex flex-col items-center border p-4 bg-white hover:bg-gray-100 active:bg-gray-200"
          >
            <p className="font-bold text-2xl">MANNED</p>
          </Link>
 
          <Link
            href="/unmanned"
            className="flex-1 flex flex-col items-center border p-4 bg-white hover:bg-gray-100 active:bg-gray-200"
          >
            <p className="font-bold text-2xl">UNMANNED</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
