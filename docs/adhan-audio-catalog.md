# Dahab Play — Adhan audio sources and release checklist

This document tracks recordings considered for the native Android prayer feature. A recording may appear in the in-app picker only after its source, performer attribution, reuse licence, audio format, duration, and offline packaging have been checked.

## Verified named recording candidate

### Ustad Hussein Sobhdel (استاد حسین صبحدل)

- Wikimedia Commons file: [اذان حسین صبحدل.webm](https://commons.wikimedia.org/wiki/File:%D8%A7%D8%B0%D8%A7%D9%86_%D8%AD%D8%B3%DB%8C%D9%86_%D8%B5%D8%A8%D8%AD%D8%AF%D9%84.webm)
- The Commons file description identifies the recording as the adhan of Master Hussein Sobhdel and lists him as the author.
- Duration: 8 minutes 30 seconds; original upload is a 1080p WebM file (about 236.49 MB).
- Permission: Wikimedia Commons VRT permission confirmation is recorded on the file page (ticket #2020110810007063).
- Licence: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).
- Required attribution: “Adhan by Ustad Hussein Sobhdel”, link to the Commons file and the CC BY-SA 4.0 licence, and disclose any audio extraction, trimming, transcoding, or other changes.
- If the recording is modified (for example, extracting the audio track or converting it to AAC/MP3), the distributed adaptation must remain under CC BY-SA 4.0 or a compatible licence and carry the required attribution.
- Status: **verified candidate; not yet bundled or enabled in the app**. The large source WebM must first be converted to a compact audio-only asset, quality-checked, and included in the APK. Do not stream the 236 MB video file as a production workaround.

## Current prototype recordings — not named muezzins

The current Android prototype contains two Wikimedia Commons CC0 recordings:
- “Beautiful adhan.ogg” — uploaded by Adam-synagda; Commons lists a duration of 2:34 and CC0 1.0.
- “Adhan.ogg” — uploaded by Aishatu98; Commons lists a duration of 0:42 and CC0 1.0.

The uploaders are not identified as the reciters. Do not display their uploader names as the muezzin's name, and do not describe these as recordings by a famous sheikh.

## Release requirements

1. Bundle approved audio files under Android resources (for example, `res/raw`) so prayer alerts and previews work offline.
2. Keep the picker labels accurate: performer only when the recording page identifies the performer; otherwise use a neutral label such as “تسجيل أذان”.
3. Show a credits/licences screen or a clear attribution section in the app.
4. Keep preview, selection persistence, and scheduled prayer playback using the same selected catalogue ID.
5. Verify the actual packaged APK and playback on a real Android device, including background/locked-screen behavior.
6. Never claim offline playback, a famous reciter, or successful real-device playback until verified.
