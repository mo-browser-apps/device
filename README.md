# MōDevice

A reference app for configuring mice and keyboards. It shows how a React UI, a TypeScript main process and a native
C++ module work together to drive real hardware over HID.

<a href="assets/screenshots/windows-devices.png"><img src="assets/screenshots/windows-devices.png" width="100%" alt="Device overview on Windows"></a>

## Features

- Finds QMK/VIA keyboards, Logitech mice on a Bolt receiver, and Razer keyboards and mice on Windows.
- Sets VIA keyboard lighting, Logitech mouse DPI and Razer static lighting.
- Without paired hardware, it shows dummy devices that also demonstrate key and button remapping.
- Shows connection, firmware and battery state live.
- Keeps added devices and their last settings between launches.
- Built with [MōBrowser](https://teamdev.com/mobrowser/), React and TypeScript.

<p align="center">
  <a href="assets/screenshots/macos-devices.png"><img src="assets/screenshots/macos-devices.png" width="49%" alt="Device overview on macOS"></a>
  <a href="assets/screenshots/macos-mouse-buttons.png"><img src="assets/screenshots/macos-mouse-buttons.png" width="49%" alt="Mouse button configuration"></a>
</p>

<p align="center">
  <a href="assets/screenshots/macos-keyboard-lighting.png"><img src="assets/screenshots/macos-keyboard-lighting.png" width="49%" alt="Keyboard lighting configuration"></a>
  <a href="assets/screenshots/macos-settings.png"><img src="assets/screenshots/macos-settings.png" width="49%" alt="App settings"></a>
</p>

## Download

Download MōDevice for macOS on Apple silicon and Windows on x64 from the
[releases page](https://github.com/mo-browser-apps/device/releases).

## Development

Requirements:

- macOS 14 or later on Apple silicon, Windows 10 or later on x64, or Ubuntu 22.04 or later on x64.
- [Node.js](https://nodejs.org/en/download/) 24.14.1 or later.
- A C++ compiler for the native module: Xcode Command Line Tools on macOS, Microsoft C++ Build Tools with the
  **Desktop development with C++** workload on Windows, or `build-essential` and `libudev-dev` on Linux.
- On Windows, for Razer devices: [Razer Synapse](https://www.razer.com/synapse) with its **Chroma Connect** module.
  Chroma apps must be allowed in Synapse.
- On Linux, for device access: the [`udev` rule](src/native/platform/70-modevice.rules).

```bash
npm install
npm run gen        # generate IPC code; run again after changing a .proto file
npm run dev        # run the app
npm run lint
npm run typecheck
npm run build      # production build for this platform
```

## Add a Device

Another model of a supported kind needs no native changes:

- For a VIA keyboard, add its vendor and product IDs and effect numbers to `KNOWN_MODELS` in
  [`via.ts`](src/main/via.ts). Without an entry, it works with the Steady effect only.
- Logitech mice behind a Bolt receiver, and Razer keyboards and mice, are found without changes.
- To show the device's own artwork, add it to `src/renderer/public/device-art/` and map its `modelId` in
  [`device-art.tsx`](src/renderer/components/art/device-art.tsx).
- On Linux, add a new vendor ID to [`70-modevice.rules`](src/native/platform/70-modevice.rules).

A new device protocol needs changes to the native driver, [`devices.proto`](src/native/proto/devices.proto), the
main-process mapping and the UI. Keep the native contract coarse: one call lists the whole hardware state, one applies
a whole setting, and a callback sends a full snapshot on every change.

## Releases

Drover builds, signs and publishes releases with [release.yml](.github/workflows/release.yml).
It also sets `app.updateServerUrl`, so builds from source don't check for updates.

## Project Layout

- `src/main/`: the device model and settings. `via.ts`, `logitech.ts` and `razer.ts` map each kind of hardware.
- `src/native/`: the HID drivers for VIA, Logitech HID++ and Razer, and the native service the main process calls.
- `src/native/platform/`: code that differs per operating system.
- `src/renderer/`: the React UI. `gateway/devices.ts` is its single entry point for device operations.

## License

MIT. See [LICENSE](LICENSE).
