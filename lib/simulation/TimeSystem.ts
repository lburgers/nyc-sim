// TimeSystem - Manages virtual time and speed controls

export type TimeSpeed = 1 | 10 | 100;

export class TimeSystem {
  private virtualTime: number = 0; // Virtual time in milliseconds
  private realStartTime: number = 0;
  private pausedAt: number = 0;
  private isPaused: boolean = true;
  private speed: TimeSpeed = 1;

  constructor(startTime: number = 0) {
    this.virtualTime = startTime;
    this.realStartTime = performance.now();
  }

  /**
   * Start the time system
   */
  start(): void {
    if (!this.isPaused) return;

    this.isPaused = false;
    this.realStartTime = performance.now();
    console.log('[TimeSystem] Started');
  }

  /**
   * Pause the time system
   */
  pause(): void {
    if (this.isPaused) return;

    this.pausedAt = this.virtualTime;
    this.isPaused = true;
    console.log('[TimeSystem] Paused at', this.formatTime(this.virtualTime));
  }

  /**
   * Toggle between play and pause
   */
  toggle(): void {
    if (this.isPaused) {
      this.start();
    } else {
      this.pause();
    }
  }

  /**
   * Set the time speed multiplier
   */
  setSpeed(speed: TimeSpeed): void {
    const wasRunning = !this.isPaused;

    if (wasRunning) {
      this.pause();
    }

    this.speed = speed;
    console.log('[TimeSystem] Speed set to', speed + 'x');

    if (wasRunning) {
      this.start();
    }
  }

  /**
   * Update the virtual time based on real elapsed time
   * Call this every frame
   */
  update(): number {
    if (this.isPaused) {
      return this.virtualTime;
    }

    const realNow = performance.now();
    const realElapsed = realNow - this.realStartTime;
    const virtualElapsed = realElapsed * this.speed;

    this.virtualTime = this.pausedAt + virtualElapsed;

    return this.virtualTime;
  }

  /**
   * Get the current virtual time in milliseconds
   */
  getTime(): number {
    return this.virtualTime;
  }

  /**
   * Get the current speed multiplier
   */
  getSpeed(): TimeSpeed {
    return this.speed;
  }

  /**
   * Check if the time system is paused
   */
  isPausedState(): boolean {
    return this.isPaused;
  }

  /**
   * Format time in HH:MM:SS
   */
  private formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Get formatted time string
   */
  getFormattedTime(): string {
    return this.formatTime(this.virtualTime);
  }
}
