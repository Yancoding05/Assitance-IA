# TeccartGPT - demarrage local

Architecture demandee:

Frontend React -> main-microservice :3002 -> AWS Lambda/OpenRouter
                         |                    |
                         |                    -> reponse IA
                         -> MongoDB
                         -> POST /send vers websocket-microservice :3001
                                               |
                                               -> chunks WebSocket vers le frontend

## 1. MongoDB

Demarrer MongoDB localement sur le port 27017.
Base utilisee par defaut: `teccartgpt`.

## 2. AWS Lambda

- Copier `lambda/index.mjs` dans la fonction Lambda.
- Ajouter `OPENROUTER_API_KEY` dans les variables d'environnement AWS.
- Creer une Function URL.
- Ne pas remettre l'ancienne cle exposee dans le fichier fourni.

## 3. websocket-microservice

```bash
cd websocket-microservice
npm install
cp .env.example .env
npm start
```

Test sante:

```text
http://localhost:3001/
```

## 4. main-microservice

```bash
cd main-microservice
npm install
cp .env.example .env
```

Modifier `LAMBDA_URL` dans `.env`, puis:

```bash
npm start
```

Test sante:

```text
http://localhost:3002/
```

## 5. frontend

```bash
cd frontend
npm install
npm start
```

Le frontend utilise par defaut:

- `http://localhost:3002`
- `ws://localhost:3001`

## Test manuel

1. Ouvrir le frontend.
2. Verifier que l'indicateur affiche `En ligne`.
3. Envoyer `Bonjour`.
4. Le main-microservice sauvegarde le prompt dans MongoDB.
5. Il appelle Lambda/OpenRouter.
6. Il sauvegarde la reponse IA.
7. Il envoie la reponse complete a `POST /send`.
8. Le websocket-microservice la decoupe et l'envoie progressivement au frontend.
9. Recharger la page: `GET /messages` doit restaurer l'historique.

## Ports

- Frontend React: 3000 (React local)
- main-microservice: 3002
- websocket-microservice: 3001
- MongoDB: 27017
