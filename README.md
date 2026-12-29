# VectorFace
Needs Node.js 22.13 or newer.

    npm install
    npm run build
    npm start

Open http://localhost:3000. The first visit creates the administrator account.
Visit /logout to sign out. Data (database and photographs) is kept in data/.

The server listens on this computer only. Before hosting it online, create the
administrator account first, put it behind HTTPS, and set HOST=0.0.0.
The camera works only on localhost or HTTPS.
