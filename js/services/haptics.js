// A tap of vibration, on devices that have it.
export function createHaptics() {
  return {
    enabled: true,
    buzz(ms) {
      if (this.enabled) navigator.vibrate?.(ms);
    },
  };
}
