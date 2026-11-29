# Nutrition Tracker

A lightweight, mobile-friendly nutrition tracking Progressive Web App (PWA) designed to simplify daily nutrition, hydration, caffeine and supplement tracking.

Built as a personal alternative to traditional calorie-counting apps, with a focus on calculating food nutrition once and reusing saved foods and meals for quick daily logging.

## ✨ Features

### 🥗 Nutrition Dashboard

* Daily protein and calorie progress rings.
* Carbohydrate, fat and fibre tracking.
* Customisable daily nutrition targets.
* Daily food and meal breakdown.
* Support for exact and estimated nutritional values.

### 🧮 Food Calculator

* Calculate nutritional values based on food packaging.
* Support for per 100g and per-serving nutritional information.
* Raw, cooked and as-sold measurement options.
* Automatically calculate nutrition based on portion size.
* Optional nutritional fields.

### 📚 Saved Foods

* Create a personal library of frequently eaten foods.
* Save default portion sizes and nutritional information.
* Quickly log foods without recalculating.
* Adjust portion sizes when needed.
* Edit and manage saved foods.

### 🍳 Saved Meals

* Combine ingredients into reusable meals.
* Calculate nutritional values for entire recipes.
* Divide meal prep batches into individual portions.
* Quickly log frequently eaten meals.

### 💧 Water Tracker

* Customisable daily hydration goal.
* Full bottle refill tracking.
* Half bottle refill tracking.
* Custom water amounts.
* Undo functionality.

### ⚡ Caffeine Tracker

* Track daily caffeine consumption in milligrams.
* Monster Ultra White available as a default caffeine source.
* Add custom drinks and pre-workout supplements.
* Support for different serving sizes.
* Customisable daily caffeine limit.
* Caffeine consumption history and timestamps.

### 💊 Creatine Tracker

* Daily creatine checkbox.
* Track supplement consistency through daily history.

### 📅 History

* View previous daily nutrition logs.
* Review weekly nutritional averages.
* Track hydration, caffeine and creatine consistency.
* Edit previous entries.

### ⚙️ Settings & Data Management

* Customisable nutrition and hydration goals.
* Adjustable caffeine limit and bottle capacity.
* JSON data import and export.
* Local data storage without requiring an account.

## 🎨 Design

* Dark purple colour scheme.
* Mint green accent colours.
* Circular nutrition progress indicators.
* Compact dashboard widgets.
* Persistent bottom navigation with SVG icons.
* Responsive desktop and mobile layouts.

## 🛠️ Technologies

* HTML5
* CSS3
* Vanilla JavaScript
* SVG Icons
* LocalStorage
* Progressive Web App (PWA)
* Service Worker API
* Web App Manifest

No external frameworks, databases or paid APIs are required.

## 🚀 Getting Started

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Install the Live Server extension if required.
4. Open `index.html` using Live Server.

The project is configured to use port `5503` for local development.

## 📱 Installing as an App

The Nutrition Tracker can be installed as a Progressive Web App on supported devices.

1. Open the hosted application in your browser.
2. Open the browser menu.
3. Select **Install app** or **Add to Home Screen**.
4. Launch the application from your home screen.

Once installed and cached, the app supports offline use.

## 🎯 Default Daily Targets

| Nutrient      |    Default Target |
| ------------- | ----------------: |
| Protein       |              115g |
| Calories      |        2,100 kcal |
| Carbohydrates |              265g |
| Fat           |               65g |
| Fibre         |               25g |
| Water         |           2,000ml |
| Caffeine      | 400mg upper limit |
| Creatine      |  Daily completion |

All numerical targets can be adjusted in Settings.

The caffeine limit is an upper limit, not a consumption goal.

## 🔒 Data & Privacy

All user data is stored locally within the browser. No account, external database or server-side storage is required.

Data includes saved foods, saved meals, daily nutrition logs, hydration, caffeine, creatine and personal settings.

Regular JSON backups are recommended, as clearing browser data or switching devices may result in the loss of locally stored information.

Backups can be exported and restored through the Settings page.

## 🧠 Project Philosophy

**Calculate once. Reuse often. Track consistently.**

Nutrition tracking should be simple, flexible and sustainable. This application prioritises consistency over perfect accuracy, allowing users to log estimated portions and reuse frequently eaten foods without needing to weigh every meal.

## 🔮 Potential Future Improvements

* Monthly nutrition calendar.
* Long-term nutrition charts.
* Custom dashboard layouts.
* Favourite foods and meals.
* Additional supplement tracking.
* Meal planning.
* Package portion calculator.
* Optional integration with other personal tracking applications.

## 📌 Project Status

**Current version:** 1.5

This project is actively being developed and improved based on everyday personal use.

## ⚠️ Disclaimer

This application is intended for personal nutrition tracking and general informational purposes. It is not a substitute for professional medical or nutritional advice.
