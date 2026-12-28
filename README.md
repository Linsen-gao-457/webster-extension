# Webster Extension

[中文说明](README.zh-CN.md)

A Chrome extension that looks up English words as you read. Double-click a word to see its definition from *Merriam-Webster's Collegiate® Dictionary* in a popup, and click the speaker to hear it pronounced.

This is an unofficial personal project, not affiliated with or endorsed by Merriam-Webster.

## Features

- Definitions, syllables, pronunciation, and part of speech, right next to the selected text
- Recorded audio pronunciations
- Inflected forms (`running`, `ran`) and spelling suggestions
- Light and dark mode
- Plain JavaScript, with no dependencies or build step

## Install

Requires Chrome 116 or later and a free API key.

1. Register at [dictionaryapi.com](https://dictionaryapi.com/register/index) and request a key for the **Collegiate Dictionary**.
2. Download or clone this repository.
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and select the repository folder.
4. On the settings page that opens, paste your key and click **Verify and save**.
5. Refresh any tabs that were already open.

To change the key later, click the extension's toolbar icon.

## Usage

- Double-click a word, or select a phrase of up to three words.
- Click outside the popup, press Esc, or scroll to close it.
- Selections in text fields and editable areas are ignored.

## Privacy

Words you select are sent to the Merriam-Webster API. Your API key is stored locally in `chrome.storage.local`, sent only to that API, and is not accessible to web pages.

## Limitations

- Does not work in Chrome's built-in PDF viewer, the body of Google Docs, or `chrome://` pages.
- Shows up to three short definitions per entry. Follow the link in the popup for examples and etymology.
- The free API is for non-commercial use and allows 1,000 queries per key per day. Results are cached for the browser session.

## Development

| File | Purpose |
|---|---|
| `content.js` | Detects selections and renders the popup in a shadow DOM |
| `background.js` | Handles lookups, caching, and audio requests |
| `lib/` | Query validation, API calls, and response parsing |
| `offscreen.*` | Plays audio outside the page, so site security policies don't block it |
| `options.*` | API key settings |

Run the unit tests (requires Node.js):

```sh
npm test
```

## Credits

Dictionary content and audio come from the [Merriam-Webster Dictionary API](https://dictionaryapi.com/). The Merriam-Webster name and logo belong to Merriam-Webster Inc.

## License

The code is released under the [MIT License](LICENSE). It does not cover the Merriam-Webster logo files in `icons/` or any content returned by the API.
