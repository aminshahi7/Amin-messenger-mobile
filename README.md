# Amin Messenger Mobile

An Expo and React Native client for the existing Amin Messenger API.

## Run

```bash
npm install
npx expo start
```

Use the Expo output to launch the app on an Android emulator or device, or an iOS simulator or device. Native photo selection and secure session persistence require a development build or a compatible Expo Go version.

## Features

- Login and account creation, including an optional square-cropped profile picture
- Secure JWT persistence with `expo-secure-store`
- Chats, unread/read status, online indicators, contacts and contact management
- Real-time STOMP messaging over the existing `/ws` endpoint
- Profile editing and saved light/dark appearance preferences

The app calls the existing production API at `amin-messenger-backend-1-1.onrender.com`; it does not run a separate backend. Authentication uses the backend's existing `token` HttpOnly cookie. On native, the JWT is saved in SecureStore and sent as a cookie for API and WebSocket requests.

## Check

```bash
npx tsc --noEmit
npx expo-doctor
```

Run the app on real iOS and Android devices to verify OS photo permissions, secure storage, and WebSocket connectivity with the deployed backend.
