# Newbert web application

React + Vite frontend for the Newbert student career and learning workspace.

Start with the [project README](../README.md) for product scope, both applications, screenshots and setup. The frontend has its own package and lockfile.

## Local development

```bash
npm ci
cp .env.example .env
npm run dev
```

Set `VITE_API_URL=http://localhost:5000/api` and start the backend separately. Google sign-in is optional; its public client ID must match the backend configuration. All `VITE_` values are delivered to the browser: never put provider keys or a JWT signing secret here.

## Checks

```bash
npm test
npm run build
```

The test script covers utility behavior in `src/utils/` and `tests/`; it is not a complete browser/end-to-end suite. The existing `npm run lint` command is also available for local review; it is not currently a CI gate.

## Code map

| Location | Responsibility |
| --- | --- |
| `src/Context/AuthContext.jsx` | Account state, cached profile, profile sync and client logout |
| `src/Services/api.js` | API base URL and bearer-token request interceptor |
| `src/pages/` | Product screens |
| `src/components/`, `src/profileComponents/`, `src/planComponents/` | Shared and feature UI |
| `src/utils/` | Calculations, formatting, resume review and study/activity helpers |

Read the [current authentication contract](../docs/AUTHENTICATION.md) and [AI implementation map](../docs/AI_SYSTEM.md). The older [Frontend to Backend Guide](docs/FRONTEND_BACKEND_GUIDE.md) and [AI Implementation Playbook](docs/AI_IMPLEMENTATION_PLAYBOOK.md) retain historical planning context; their future-work lists are not a current implementation checklist.
