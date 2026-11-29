# Portrait rendering checks

## Android Chrome

Measured with the packed SDK and a production Vite fixture on a Samsung Galaxy A36 (SM-A366B), Android 17. Each row is one run of 60 animation-frame intervals. The gallery scrolls during the sample. Mount time includes two animation frames; the static-image case also waits for image decoding. P95 is the 95th percentile interval between callbacks, including the browser's work. It is a responsiveness measure for this fixture, not renderer CPU time.

| Scenario | Mount (ms) | P95 interval (ms) | Intervals over 33 ms |
| --- | ---: | ---: | ---: |
| One speaking portrait, 256 px | 29.9 | 17.3 | 0 |
| Twelve live portraits, 48 px | 56.5 | 19.9 | 0 |
| Forty-eight classic live avatars | 168.4 | 68.9 | 42 |
| Forty-eight live portraits | 172.6 | 69.2 | 54 |
| Forty-eight portrait images | 329.4 | 18.1 | 1 |

For a dense directory, generate image URLs once, reuse them and load images as rows become visible. The static case cost more at initial decode and scrolled more smoothly. Keep a live instance for the selected speaker. All live scenarios recorded zero avatar attribute or child mutations during the 500 ms offscreen observation.

A three-second speaking portrait exported as a 720 × 720 MP4 of 276,619 bytes. Browser-process PSS peaked at 235,983 KiB across eight samples including the pre-export reading. Renderer, GPU and codec allocations in other processes are outside this measurement, and sub-sample spikes can be missed.

## Browser compatibility checks

Desktop Chromium passed the packed fixture's front and three-quarter rendering checks, save success and failure, recognition scoring and reset, and offscreen animation checks. Firefox 161 and WebKitGTK passed interaction checks for rendering the four portraits, changing the view, saving successfully, simulating an offline failure, and starting a recognition round.

## Reproduce

Use the [packed browser fixture](https://github.com/kaleabcodes/amsal-avatars/tree/main/examples/portraits) for the live and static scenarios. Its browser check saves deterministic front and three-quarter screenshots, frame-interval summaries, and save success/failure checks. Use the [Expo example](https://github.com/kaleabcodes/amsal-avatars/tree/main/examples/expo) for native profiling. Run the same build on the same device when comparing changes.
