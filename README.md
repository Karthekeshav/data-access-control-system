# Data Access Control Management System

A placement project built with React, Node.js, Express, and MongoDB Atlas. Admins create datasets and grant or revoke access. Regular users can view only the datasets assigned to them.

## Local setup for a fresh clone

1. Run `npm ci` and `npm --prefix frontend ci` from the project root.
2. Set `MONGODB_URI` and `JWT_SECRET` in a local `.env` file. Keep this file out of Git.
3. Start the API with `npm run dev`.
4. In a second terminal at the project root, run `npm --prefix frontend run dev` and open `http://localhost:5173`.

## Demo

1. Sign in as an admin and create a dataset.
2. Grant a regular user access through Manage access.
3. Sign in as that user and open the dataset.
4. Revoke access as the admin, then refresh the user's dashboard to verify that the dataset disappears.

New accounts register as regular users. For a fresh demo database, register a separate account and set its role to `ADMIN` in the `users` collection in MongoDB Atlas.
