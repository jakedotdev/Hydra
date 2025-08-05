# Hydra - Smart Plant Watering System

A React Native mobile application for monitoring and controlling an IoT-based Smart Plant Watering System.

## Features

- **Plant Monitoring**: Real-time monitoring of soil moisture, temperature, and humidity
- **Automatic Watering**: Set thresholds for automatic watering based on soil moisture levels
- **Manual Watering**: Manually control watering pumps for each plant
- **Data Visualization**: View historical sensor data through interactive charts
- **Watering History**: Track watering events and system activity
- **User Profiles**: Manage user accounts and preferences
- **Push Notifications**: Receive alerts when plants need attention

## Technologies Used

- **Frontend**: React Native, React Navigation, React Native Chart Kit
- **Backend**: Firebase (Authentication, Realtime Database, Firestore)
- **IoT Hardware**: ESP8266, Relay Module, Soil Moisture Sensors, Temperature & Humidity Sensors

# Getting Started

> **Note**: Make sure you have completed the [Set Up Your Environment](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

## Step 1: Start Metro

First, you will need to run **Metro**, the JavaScript build tool for React Native.

To start the Metro dev server, run the following command from the root of your React Native project:

```sh
# Using npm
npm start

# OR using Yarn
yarn start
```

## Step 2: Build and run your app

With Metro running, open a new terminal window/pane from the root of your React Native project, and use one of the following commands to build and run your Android or iOS app:

### Android

```sh
# Using npm
npm run android

# OR using Yarn
yarn android
```

### iOS

For iOS, remember to install CocoaPods dependencies (this only needs to be run on first clone or after updating native deps).

The first time you create a new project, run the Ruby bundler to install CocoaPods itself:

```sh
bundle install
```

Then, and every time you update your native dependencies, run:

```sh
bundle exec pod install
```

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Project Structure

```
hydra-app/
├── src/
│   ├── assets/           # Images, fonts, and other static assets
│   ├── components/       # Reusable UI components
│   ├── constants/        # App constants and configuration
│   ├── context/          # React Context providers
│   ├── hooks/            # Custom React hooks
│   ├── navigation/       # Navigation configuration
│   ├── screens/          # App screens
│   │   ├── auth/         # Authentication screens
│   │   └── main/         # Main app screens
│   ├── services/         # API and service functions
│   └── utils/            # Utility functions
├── .env                  # Environment variables
├── App.tsx               # Root component
└── index.js              # Entry point
```

## Firebase Setup

1. Create a new Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Enable Authentication with Email/Password
3. Create a Realtime Database with the following structure:
   ```
   /plants/{plantId}/
     ├── sensors/
     │   ├── soilMoisture: number
     │   ├── temperature: number
     │   └── humidity: number
     ├── pump/
     │   ├── status: string ("on" | "off")
     │   └── lastUpdated: timestamp
     └── wateringHistory/
         ├── {eventId}/
         │   ├── method: string ("manual" | "automatic")
         │   ├── duration: number
         │   └── timestamp: timestamp
   ```
4. Create a Firestore Database with the following collections:
   ```
   /users/{userId}/
     ├── displayName: string
     ├── email: string
     ├── createdAt: timestamp
     ├── lastLogin: timestamp
     └── settings/
         ├── notificationsEnabled: boolean
         ├── autoWateringEnabled: boolean
         └── darkModeEnabled: boolean
   ```

## Hardware Setup

The IoT hardware setup consists of:

1. ESP8266 microcontrollers
2. Relay modules for controlling water pumps
3. Soil moisture sensors
4. DHT22 temperature and humidity sensors
5. Water pumps

The ESP8266 is programmed to:
- Read sensor data at regular intervals
- Send data to Firebase Realtime Database
- Listen for pump control commands
- Automatically water plants based on soil moisture thresholds

## Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

## Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
