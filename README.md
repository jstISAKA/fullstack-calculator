# Full-Stack Calculator

A React + TypeScript calculator that calls a Go REST API for every calculation.
It supports addition, subtraction, multiplication, division, powers, square roots and percentages.

<img src="docs/screenshot.jpg" alt="Calculator showing 12.5 × 8 = 100" width="300">

## Setup

Requirements:

- [Go](https://go.dev/dl/) 1.27.5 or newer
- [Node.js](https://nodejs.org/) 22.22.2 or newer in the 22 line, or 24.15 or newer
- Optional: [Docker](https://www.docker.com/)

```bash
git clone https://github.com/jstISAKA/fullstack-calculator.git
cd fullstack-calculator/frontend
npm install
cd ..
```

The backend uses only the Go standard library, so it has nothing to install.

## Run

Start the backend and the frontend in two terminals, both from the project folder.

```bash
cd backend
go run .
```

```bash
cd frontend
npm run dev
```

Open http://localhost:5173. The backend listens on http://localhost:8080.
The calculator also works with the keyboard: digits, `.`, `+ - * /`, Enter, Backspace and Escape.

### Run with Docker

One container serves both the frontend and the API. Stop the backend first if it is still using port 8080.

```bash
docker build -t calculator .
docker run --rm -p 8080:8080 calculator
```

Open http://localhost:8080.

## Test

```bash
cd backend
go test ./...
```

```bash
cd frontend
npm test
```

### Coverage

| Layer | Part | Statements |
|---|---|---|
| Backend | `internal/calculator` | 100% |
| Backend | `internal/api` | 98.1% |
| Backend | `main.go` | 0% |
| **Backend** | **Total** | **85.1%** |
| **Frontend** | **Total** | **97.4%** |

`main.go` is at 0% because it only reads settings and starts the server. A unit test would mostly test
Go itself, so it was checked by running the server and the Docker image. The same applies to the
frontend's `main.tsx`.

To generate the reports:

```bash
cd backend
go test ./... "-coverprofile=coverage.out"
go tool cover "-func=coverage.out"
go tool cover "-html=coverage.out"
```

```bash
cd frontend
npm run coverage
```

The frontend command also writes an HTML report to `frontend/coverage/index.html`.

## API

`POST /api/v1/calculate` takes an operation and its numbers, and returns `{"result": <number>}`.

The examples use Bash syntax. On Windows, run them in Git Bash.

```bash
# Addition: {"result":8}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"add","a":5,"b":3}'

# Subtraction: {"result":2}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"subtract","a":5,"b":3}'

# Multiplication: {"result":15}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"multiply","a":5,"b":3}'

# Division: {"result":2.5}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"divide","a":10,"b":4}'

# Power, a^b: {"result":1024}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"power","a":2,"b":10}'

# Square root, takes only a: {"result":3}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"sqrt","a":9}'

# Percentage, a% of b: {"result":30}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"percentage","a":20,"b":150}'
```

### Errors

Every error has the same shape: a stable `code` for programs and a `message` for people.

```bash
# 422 {"error":{"code":"DIVISION_BY_ZERO","message":"division by zero"}}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"divide","a":10,"b":0}'

# 400 {"error":{"code":"MISSING_OPERAND","message":"missing number: b"}}
curl -X POST http://localhost:8080/api/v1/calculate -d '{"operation":"add","a":5}'
```

| Status | Codes |
|---|---|
| 400 | `INVALID_BODY`, `UNKNOWN_OPERATION`, `MISSING_OPERAND`, `UNEXPECTED_OPERAND` |
| 404 | `NOT_FOUND` |
| 405 | `METHOD_NOT_ALLOWED` |
| 422 | `DIVISION_BY_ZERO`, `NEGATIVE_SQRT`, `OVERFLOW`, `UNDEFINED_RESULT` |
| 500 | `INTERNAL_ERROR` |

## Design decisions

- **One endpoint for all operations.** They share the same input, validation and output. Seven endpoints
  would repeat that code, while a new two-number operation now needs one line in the API.
- **400 or 422.** 400 means that the request itself is wrong, such as broken JSON or a missing number.
  422 means that the request is well formed, but the calculation has no usable result.
- **Missing is not zero.** The backend reads numbers as pointers, so a missing `b` is an error while `0` is valid.
- **`float64` numbers, rounded only for display.** `0.1 + 0.2` is `0.30000000000000004` in the API and
  `0.3` on the screen. The next calculation continues with the raw result. The display rounds to 15
  *significant* digits, so very small numbers never turn into `0`. Exact decimals would need another library.
- **Math only in the backend.** The rules and edge cases live in one place. The cost is one request per
  calculation, so the calculator does not work offline.
- **Keypad logic outside React.** `keypad.ts` is a pure function from state and key to the next state,
  so every rule is tested without rendering.
- **No lost keys.** The buttons are inactive while a request is running. Keys typed on the keyboard in
  that time wait for the answer, so fast typing cannot silently change a calculation.
- **No CORS setup.** The Vite proxy in development and the single server in Docker keep everything on one origin.

## Assumptions

- **Calculations run from left to right**, as on a basic pocket calculator. There is no operator
  precedence: `2 + 3 × 4 =` gives `20`, not `14`.
- **`a % of b` means a percent of b**: `20 % of 150 =` gives `30`.
- **A typed number has at most 15 digits**, because `float64` can represent every such number reliably.
- `0` to the power of `0` is `1`, as in most programming languages.
- Results closer to zero than about `5e-324` become `0`, which is a limit of `float64`.

## Use of AI

This project was built step by step with Claude Code. I set the requirements and behaviour rules, approved
the design and each step, and tried the result in the browser. The AI wrote the code, tests and documentation
under that direction. The prompts are in [PROMPTS.md](PROMPTS.md), translated from Turkish to English.
