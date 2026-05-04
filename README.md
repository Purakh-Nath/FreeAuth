# FreeAuth

A minimal, clean authentication app built with **Vanilla JS** using the [FreeAPI.app](https://freeapi.app) auth module.

---

## Folder Structure

```
freeauth/         
├── index.html          single-page app (login + register + dashboard)
├── style.css           all styles
├── app.js              all logic (API calls, auth state, UI)
└── README.md      
```

**That's it. 3 files.** No build step, no framework, no node_modules.



## How CORS Is Handled

This is the most common confusion point. Here's exactly what we do

### Problem
- Our frontend is on `localhost:3000`
- The API is on `api.freeapi.app`
- Different origins -> CORS kicks in
- httpOnly cookies are extra tricky: the server must set `SameSite=None; Secure` for them to travel cross-origin

### Solution (dual strategy in `app.js`)

```js

// store + send the access token as a Bearer header
localStorage.setItem("freeauth_token", accessToken)   // saved on login
headers["Authorization"] = `Bearer ${token}`           // sent on every request
```

The API returns the `accessToken` in the **response body** on login.  
We grab it and store it in `localStorage`.  
Every subsequent request includes it as `Authorization: Bearer <token>`.

This means:
- Even if cookies can't travel cross-origin -> Bearer token works
- Even if localStorage is cleared -> cookies might still work


## Features

- Login / Register / Logout
- Current user profile with avatar
- Loading spinners on every async action
- Skeleton loader while fetching user
- Raw JSON response viewer
- Persisted session (token in localStorage)
- Password show/hide toggle
- Responsive (mobile-friendly)
- CORS-safe on any domain