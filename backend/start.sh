#!/bin/bash
cd /home/runner/workspace/backend
CGO_ENABLED=0 go build -o /tmp/voltlink-api . && /tmp/voltlink-api
