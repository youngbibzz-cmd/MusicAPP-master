# MusicApp Master

This project contains a React/Vite frontend in `frontend/` and the supplied Express/MongoDB API in `MusicBackend/`.

## Configure

1. Make sure MongoDB is running locally or use your MongoDB connection string.
2. Copy `MusicBackend/.env.example` to `MusicBackend/.env`. Set `MONGO_URI`, a private `JWT_SECRET`, and admin credentials. `LYRICS_API_KEY` is optional. Do not commit `.env` files.
3. `frontend/.env` is already configured to call `http://localhost:8081`. If you need to recreate it, copy `frontend/.env.example` to `frontend/.env` and set your Cloudinary cloud name and unsigned upload preset for audio uploads.
4. Install both apps' dependencies from this project folder:

   ```sh
   npm run install:all
   ```

## Run

Open two terminals in this project folder:

```sh
npm run dev:backend
```

```sh
npm run dev:frontend
```

Open the Vite URL shown by the frontend terminal. The API health endpoint is `http://localhost:8081/`.

On first setup, seed the admin account using the credentials in `MusicBackend/.env`:

```sh
npm run seed:admin
```

## Build and tests

```sh
npm run build
npm test
```

The frontend sends API requests to the backend at `VITE_API_URL`. The Discover page also searches Apple’s iTunes catalog via `GET /api/catalog/itunes/search?term=...&country=US&limit=12`; the endpoint returns store links and available previews. The backend allows the Vite development origin and serves authentication, songs, playlists, artists, user management, and catalog search under `/api`.
