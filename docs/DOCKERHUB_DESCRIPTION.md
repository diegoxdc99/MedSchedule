# Docker Hub Content

## 📌 Short Description (for the "Description" field)
*Choose one of these (max 100 chars):*

1. **Modern medication scheduling app with PDF export, privacy-first design, and dark mode.**
2. **Generate, track, and export medication schedules. Privacy-focused, responsive, and easy to use.**
3. **The ultimate medication assistant. Smart scheduling, PDF exports, and zero tracking.**
4. **React & Vite powered medication manager. Fast, secure, and beautiful.**

---

## 📄 Overview / Readme (for the "Repository Overview" section)

# MedSchedule Pro 💊

**Your Personal Medication Assistant.**

MedSchedule Pro is a modern, privacy-focused web application designed to simplify medication management. Generate complex schedules, track daily doses, and export professional PDFs—all from a beautiful, responsive interface.

![MedSchedule Pro Banner](https://raw.githubusercontent.com/diegoxdc99/MedSchedule/main/docs/images/Screenshot-app.png)

## 🌟 Why MedSchedule Pro?

- **🔒 Privacy First**: All data is processed locally in your browser. No tracking, no external databases.
- **🎨 Modern Design**: Sleek glassmorphism UI that looks great on desktop, tablet, and mobile.
- **🌍 Global Ready**: Native support for English & Spanish (ES), with 12h/24h time formats.
- **⚡ Lightning Fast**: Built with React 19 and Vite for instant load times.

## ✨ Key Features

- **📅 Smart Scheduling**: effortless dose calculation based on duration (days) or total quantity.
- **✅ Interactive Tracking**: Keep track of your intake with an intuitive checklist interface.
- **🖨️ PDF Export**: Generate clean, printable schedules with 1 or 2-column layouts.
- **📆 Calendar Sync**: download an .ics file ready to import into Google Calendar, Outlook or Apple Calendar.
- **🌙 Dark Mode**: Fully supported dark/light themes that adapt to your system preferences.

## 🚀 Quick Start

Get up and running in seconds. The image is lightweight and production-ready, served via Nginx.

```bash
docker run -d -p 3000:80 diegoxdc99/medschedule:latest
```

Once running, access the application at `http://localhost:3000`.

## 🛠️ Under the Hood

Built with a robust modern stack ensuring reliability and maintainability:

- **Frontend**: React 19, TypeScript 6.0
- **Build Tool**: Vite 8
- **Styling**: TailwindCSS 4
- **State**: Zustand 5
- **Utilities**: date-fns, i18next, jsPDF

## 📝 Environment Variables

None. This image serves static files on port `80`; map it to any host port with `-p`.

## 🤝 Contributing & License

Open source and community-driven.
Licensed under **MIT**.

---
*Maintained by [Diego](https://github.com/diegoxdc99)*
