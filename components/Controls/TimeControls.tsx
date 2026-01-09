'use client';

import React from 'react';

interface TimeControlsProps {
  isPlaying: boolean;
  speed: 1 | 10 | 100;
  onTogglePlay: () => void;
  onSpeedChange: (speed: 1 | 10 | 100) => void;
}

export default function TimeControls({
  isPlaying,
  speed,
  onTogglePlay,
  onSpeedChange,
}: TimeControlsProps) {
  const speedOptions: Array<1 | 10 | 100> = [1, 10, 100];

  return (
    <div className="bg-black/80 text-white p-4 rounded backdrop-blur-sm">
      <h3 className="text-sm font-bold mb-3">Time Controls</h3>

      <div className="flex flex-col gap-3">
        {/* Play/Pause Button */}
        <button
          onClick={onTogglePlay}
          className={`px-4 py-2 rounded font-medium transition-colors ${
            isPlaying
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {isPlaying ? '⏸ Pause' : '▶ Play'}
        </button>

        {/* Speed Controls */}
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Speed</label>
          <div className="flex gap-2">
            {speedOptions.map((s) => (
              <button
                key={s}
                onClick={() => onSpeedChange(s)}
                className={`flex-1 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  speed === s
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
