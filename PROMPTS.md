# Prompts

Prompts used to build this project with Claude Code, in order, translated from Turkish to English.
Some short messages are merged or lightly edited for clarity. Minor messages, such as opening the
editor or pasting the assignment text, are omitted for brevity.

## Prompt 1

```text
I am doing a technical assignment for a junior software engineer position. Work with me step by step: I need to be able to explain every line in the interview. Speak Turkish with me; write the code, comments, commit messages and README in English.

GOAL
A full-stack calculator: a React interface that calls a separate backend REST API.

REQUIREMENTS
- Operations: addition, subtraction, multiplication, division. Optional: exponentiation, square root, percentage.
- Frontend: React + TypeScript, clear interface, input validation, error handling, responsive design (basic mobile support).
- Backend: Go, REST, JSON responses. Validate input and handle edge cases (division by zero, invalid data, square root of a negative number, overflow).
- Unit tests and a test coverage report for both layers.
- README: setup, how to run the frontend and backend, example API calls, design decisions and assumptions.
- Optional: a Dockerfile that runs both together.

PRIORITIES
Correctness, clarity and maintainable code come before extra features. Total target time is 2-4 hours. Keep dependencies to a minimum.

WAY OF WORKING
1. First check whether Go, Node and Git are installed. Then propose the folder structure, API design and important choices, and wait for my approval. Do not write code before that.
2. Then proceed in this order: backend logic + tests, HTTP layer + tests, frontend + tests, README, Docker.
3. After each step, run the tests, briefly explain the code, ask 1-2 questions that could come up in the interview, and suggest a commit message. Wait for my approval before moving to the next step.
4. I need to share the prompts I used. Save all my messages word for word and in order to PROMPTS.md. Below the Turkish ones, also add an English translation.
5. Do not commit secrets or personal data. Do not push to a remote repository without asking me.
```

## Prompt 2

```text
I approve the design and installing Go. Also add these to the plan:

1. The coverage report is mandatory in the assignment. Write in the README how to generate it for the backend and frontend, and also put a summary of the results in the repo.
2. The backend should distinguish a missing number from the value 0: {"operation":"add","a":5} must return 400, while b: 0 must be valid. Write tests for both.
3. The meaning of the percentage operation should be clearly visible in the interface, for example "a% of b".
4. If the backend is unreachable, the interface should show an understandable error. The button should be disabled while a request is in progress.
5. Rounding should happen only in the display; the API should return the raw result. Very large and very small numbers should not look like 0 because of rounding.

Now install Go and do only the first step: backend logic and its tests. I am new to Go, so briefly explain the basic concepts too while explaining the code.
```

## Prompt 3

```text
I approve the first step. My GitHub username is jstISAKA. Get my account id from https://api.github.com/users/jstISAKA and build my noreply address in the form ID+jstISAKA@users.noreply.github.com. Set it for this repo only, show me the address and make the commit.
Keep the Co-Authored-By line; the commit message you suggested is fine.

Then move on to the second step: the HTTP layer and its tests. Both tests for the missing number versus 0 distinction should be here. When done, run the server and try one successful and one failing real request, and show me the outputs.

Do not push to GitHub yet; we will create the repo together at the very end.
```

## Prompt 4

```text
I approve the second step, commit it with the message you suggested. Keep my author name as it is.

Before the commit, check two small things; if they are missing, add and test them:
- There should be a reasonable size limit on the request body.
- The MISSING_OPERAND message should say which number is missing (a or b).

Then move on to the third step: the frontend and its tests. Do not forget the interface items I asked for earlier: the "a% of b" explanation, an understandable error if the backend is unreachable, a disabled button while a request is in progress, and correct display of very large and very small numbers. The design should be simple and tidy, and comfortable to use on a phone too.

When done, run the backend and frontend together and give me the address; I will try it in the browser as well. I know React, so explain only the important decisions.
```

## Prompt 5

```text
The current form-based UI doesn't feel like a real calculator. Did the assignment ask for it to be done this way?
```

## Prompt 6

```text
Yes, turn the interface into a simple keypad. First commit the working form version, so we have a point we can go back to.

The layout should have 4 columns:
[ C (2 columns) ] [ ⌫ (2 columns) ]
√    x^y   % of   ÷
7    8     9      ×
4    5     6      −
1    2     3      +
±    0     .      =

Behaviour rules, write a test for each:
- Negative numbers can be entered with ±.
- "." cannot be entered a second time in one number.
- If two operation keys are pressed in a row, the last one counts.
- After =, pressing a digit starts a new calculation, and pressing an operation key continues with the result.
- After an error, C or a digit makes a clean start.
- If = is pressed before the second number is entered, no request is sent.
- The keyboard works: digits, + - * /, Enter, Backspace, Escape.

The backend should still do all the calculations; there should be no math in the frontend. Do not add history or memory keys. Write left-to-right calculation as an assumption in the README.

When done, give me the address; I will try it in the browser.
```

## Prompt 7

```text
I tried it, it works. Commit with the message you suggested and move on to the README and coverage step.

The README should be in English, short and scannable:
- Setup, running the backend and frontend, running the tests
- A curl example for every operation, and error examples
- Design decisions: single endpoint, the 400 vs 422 distinction, float64 and rounding, math only in the backend
- Assumptions: left-to-right calculation, the meaning of percentage, the 15-digit limit
- A coverage summary and how to generate the report; why main.go is at 0%
- How AI was used, with a link to PROMPTS.md
- A screenshot

Then add the Dockerfile. Build it in Docker and verify that it really works by doing a calculation on the page that opens.

Finally, clone the repo into an empty folder, set it up by following only the steps in the README, and run the tests. If any step gets stuck, fix the README. Also check whether there is personal data or secret information in PROMPTS.md and the commit history. Do not push; let me know.
```

## Prompt 8

````text
An unexpected error occurred
Docker Desktop encountered an unexpected error and needs to close.

```
starting services: initializing Inference manager: listening on unix://C:\Users\user\AppData\Local\Docker\run\dockerInference: remove C:\Users\user\AppData\Local\Docker\run\dockerInference: The file cannot be accessed by the system. (listener: The filename, directory name, or volume label syntax is incorrect.)
```

I got this error while starting Docker Desktop. How should I fix it?
````

## Prompt 9

```text
I approve the final state. Please create the public repository and push the code.
```
