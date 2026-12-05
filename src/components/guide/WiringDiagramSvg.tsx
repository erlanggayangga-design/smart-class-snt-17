"use client";

import React from "react";

const PINS = [
  { rc522: "3.3V", esp32: "3V3", color: "#9B2226", note: "Daya 3.3V (WAJIB)" },
  { rc522: "GND", esp32: "GND", color: "#161614", note: "Ground" },
  { rc522: "RST", esp32: "GPIO 22", color: "#575651", note: "Reset" },
  { rc522: "SDA (SS)", esp32: "GPIO 5", color: "#575651", note: "SPI CS" },
  { rc522: "SCK", esp32: "GPIO 18", color: "#575651", note: "SPI Clock" },
  { rc522: "MISO", esp32: "GPIO 19", color: "#575651", note: "Master In" },
  { rc522: "MOSI", esp32: "GPIO 23", color: "#575651", note: "Master Out" },
];

export function WiringDiagramSvg() {
  return (
    <div className="overflow-x-auto rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] p-4">
      <svg
        viewBox="0 0 680 310"
        className="mx-auto h-auto w-full max-w-[660px]"
        role="img"
        aria-label="Diagram skematik kabel ESP32 ke modul RFID RC522"
      >
        {/* Board ESP32 */}
        <rect
          x="20"
          y="20"
          width="210"
          height="270"
          rx="6"
          fill="#FFFFFF"
          stroke="#D0CFC7"
          strokeWidth="1.5"
        />
        <rect x="20" y="20" width="210" height="36" rx="6" fill="#18181B" />
        <rect x="20" y="46" width="210" height="10" fill="#18181B" />
        <text
          x="125"
          y="43"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="600"
          fontFamily="ui-monospace, monospace"
        >
          ESP32 DevKit v1 (VSPI)
        </text>

        {/* Board RC522 */}
        <rect
          x="450"
          y="20"
          width="210"
          height="270"
          rx="6"
          fill="#FFFFFF"
          stroke="#D0CFC7"
          strokeWidth="1.5"
        />
        <rect x="450" y="20" width="210" height="36" rx="6" fill="#F2F2EF" />
        <rect x="450" y="46" width="210" height="10" fill="#F2F2EF" />
        <line x1="450" y1="56" x2="660" y2="56" stroke="#E4E4DF" strokeWidth="1" />
        <text
          x="555"
          y="43"
          textAnchor="middle"
          fill="#161614"
          fontSize="12"
          fontWeight="600"
          fontFamily="ui-monospace, monospace"
        >
          RFID RC522 (3.3V)
        </text>

        {/* Baris pin & kabel penghubung */}
        {PINS.map((pin, idx) => {
          const y = 84 + idx * 30;
          return (
            <g key={pin.rc522}>
              {/* Garis kabel */}
              <line
                x1="230"
                y1={y}
                x2="450"
                y2={y}
                stroke={pin.color}
                strokeWidth={idx === 0 ? "2.2" : "1.5"}
                strokeDasharray={idx >= 2 ? "none" : "none"}
              />
              {/* Titik pin kiri (ESP32) */}
              <circle cx="222" cy={y} r="4" fill={pin.color} />
              <text
                x="208"
                y={y + 4}
                textAnchor="end"
                fill="#161614"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="ui-monospace, monospace"
              >
                {pin.esp32}
              </text>

              {/* Label tengah */}
              <rect
                x="292"
                y={y - 10}
                width="96"
                height="19"
                rx="3"
                fill="#FFFFFF"
                stroke="#E4E4DF"
              />
              <text
                x="340"
                y={y + 3}
                textAnchor="middle"
                fill={idx === 0 ? "#9B2226" : "#575651"}
                fontSize="10"
                fontWeight={idx === 0 ? "600" : "500"}
                fontFamily="sans-serif"
              >
                {pin.note}
              </text>

              {/* Titik pin kanan (RC522) */}
              <circle cx="458" cy={y} r="4" fill={pin.color} />
              <text
                x="472"
                y={y + 4}
                textAnchor="start"
                fill={idx === 0 ? "#9B2226" : "#161614"}
                fontSize="11.5"
                fontWeight="600"
                fontFamily="ui-monospace, monospace"
              >
                {pin.rc522}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
