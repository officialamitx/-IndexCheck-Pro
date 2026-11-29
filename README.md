# 🚀 IndexCheck Pro – Bulk Google Index Checker

**IndexCheck Pro** is a lightweight Chrome extension that helps users check the Google indexing status of multiple URLs in one place.

Instead of manually searching every URL on Google, users can paste multiple URLs into the extension, start the checking process, and view the results through a simple dashboard.

Built with **HTML, CSS, JavaScript, and Chrome Extension Manifest V3**, IndexCheck Pro works directly inside Google Chrome without requiring Python, Flask, Selenium, or a local backend server.

---

## ✨ Features

- **Bulk URL Checking:** Check multiple URLs in a single session.
- **Automatic Google Search:** Uses Google `site:` search queries to inspect URL visibility.
- **Indexing Status:** Displays Indexed, Not Indexed, and Check Error statuses.
- **Progress Tracking:** Monitor the checking process in real time.
- **Pause & Resume:** Control the checking process whenever needed.
- **Stop Checking:** Stop an active checking session.
- **Duplicate Removal:** Automatically removes duplicate URLs.
- **CSV Export:** Export checking results for analysis in Excel or other spreadsheet applications.
- **Local Storage:** Save checking results in your Chrome profile.
- **No Backend Required:** Runs directly as a Chrome extension.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Extension interface |
| CSS3 | User interface and styling |
| JavaScript | Application logic |
| Chrome Extension Manifest V3 | Browser extension framework |
| Chrome Storage API | Local result storage |
| Chrome Tabs API | Google Search tab management |
| Chrome Downloads API | CSV report export |

## 📁 Project Structure

```text
IndexCheck-Pro/
│
├── manifest.json
├── popup.html
├── popup.js
├── style.css
├── background.js
├── checker.js
│
└── README.md
```

## 📥 Installation

### Install from GitHub

1. Download or clone this repository.
2. Extract the project folder if downloaded as a ZIP.
3. Open Google Chrome.
4. Navigate to `chrome://extensions/`.
5. Enable **Developer mode**.
6. Click **Load unpacked**.
7. Select the `IndexCheck-Pro` project folder.
8. Pin IndexCheck Pro to your Chrome toolbar.

The extension is now ready to use.

### Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your actual GitHub repository URL.

## 🚀 How to Use

1. Open IndexCheck Pro from the Chrome toolbar.
2. Paste your URLs into the input area, one URL per line.
3. Click **Check Indexing**.
4. Allow the extension to process the URLs.
5. Monitor the progress and view the results.
6. Export the results as a CSV file.

### Available Statuses

| Status | Meaning |
|---|---|
| INDEXED | A Google Search result heading was detected. |
| NOT INDEXED | Google explicitly displayed a no-results message. |
| CHECK ERROR | CAPTCHA, restrictions, timeout, or an unrecognized search layout prevented reliable detection. |

## ⚙️ How It Works

IndexCheck Pro uses a sequential checking system:

1. The user submits multiple URLs.
2. The extension validates and removes duplicate URLs.
3. The background service worker manages the checking queue.
4. A temporary Google Search tab is opened using a `site:` query.
5. The content script inspects the Google Search results page.
6. The result is sent to the background service worker.
7. The temporary tab is closed and the next URL is processed.
8. Results are stored locally and can be exported.

## 🔒 Privacy

- URLs and checking results are stored locally in the browser using Chrome Storage.
- The extension does not require a separate account or backend server.
- Submitted URLs are sent to Google as part of the Search queries.
- The extension does not intentionally transmit checking history to a separate application server.

## ⚠️ Important Disclaimer

IndexCheck Pro uses Google Search `site:` queries to identify indexing signals. Google Search results are not a definitive source of indexing status.

A URL missing from search results may still be indexed by Google.

Google may also display CAPTCHA pages, consent screens, or automated-query restrictions. In these situations, the extension may report `CHECK ERROR`.

For authoritative indexing information about websites you own or manage, use Google Search Console.

Please use the extension responsibly and avoid excessive automated searches.

## 🗺️ Future Improvements

- Improved Google Search result detection.
- Automatic retry for failed URLs.
- Configurable checking intervals.
- Better recovery after browser restarts.
- Excel `.xlsx` export.
- Google Search Console integration.
- Improved checking history and reporting.
- Enhanced user interface and dashboard.

## 🤝 Contributing

Contributions, bug reports, feature suggestions, and improvements are welcome.

1. Fork this repository.
2. Create a new branch.
3. Make your changes.
4. Submit a Pull Request.

## 📄 License

Choose and add an appropriate open-source license before distributing this project. For example, MIT License.

---

**Developed with ❤️ for SEO professionals, website owners, and developers.**

⭐ If you find IndexCheck Pro useful, consider starring the repository on GitHub.
