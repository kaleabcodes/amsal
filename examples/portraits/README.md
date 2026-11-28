# Portraits and application states

From this directory, run `npm run amsal`, `npm install`, then `npm start`. The demo uses the same tarball layout as an npm consumer. Run the pack command again after changing the library, then refresh the installed tarball.

The directory shows stable account avatars and separate display names. The save form writes to local storage after a simulated request delay. Select the offline option to exercise its failure state.

For the visual pilot, compare the four portraits with matching hair and clothes, then switch to three-quarter view. To test recognition, use an unlabelled, shuffled second sheet and record which identities five unfamiliar viewers match or confuse.

Run `npx playwright install chromium firefox webkit` followed by `npm run check:browsers` for the browser checks, screenshots and performance samples. Results go to `artifacts/`.
