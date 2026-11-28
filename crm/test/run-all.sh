#!/bin/sh
# Roda todos os testes do CRM a partir da raiz do repositório:  sh crm/test/run-all.sh
set -e
node crm/build.mjs
node crm/access.test.mjs
node crm/test/server.test.mjs
