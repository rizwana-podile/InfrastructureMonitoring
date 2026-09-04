.PHONY: all install build test start dev clean

all: install build test

install:
	npm install
	cd backend && npm install
	cd frontend && npm install
	cd monitoring-agent && npm install

build:
	cd frontend && npm run build

test:
	node backend/tests/runner.js

start:
	node index.js

dev:
	npm run dev

clean:
	rm -rf frontend/dist coverage
