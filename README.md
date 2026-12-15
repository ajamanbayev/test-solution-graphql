Wallet
======

GraphQL ledger for a multi-currency wallet. NestJS, Prisma, PostgreSQL, two
app replicas behind nginx.

`make up` starts Postgres, applies migrations, then serves `app1` and
`app2` on port 3000. The rules behind the numbers are in
[`DECISIONS.md`](DECISIONS.md).


## Getting started

```bash
make up     # docker compose up --build (database + two app replicas + nginx)
make down   # stop and remove containers, images, and volumes
```

GraphQL: <http://localhost:3000/graphql>

Health: <http://localhost:3000/health> returns `{"status":"ok","hostname":"..."}`.
The two replicas have different hostnames. Balances are computed in Postgres,
so either replica answers the same query with the same numbers.


## API

```graphql
query {
  user(name: "Alice") {
    name
    accounts {
      currency
      balance
      available
      transactions { amount createdAt }
    }
    monthlyStats {
      month
      income
      expense
      count
    }
  }
}
```

`user(name:)` is an exact, case-sensitive match. Amounts are the `Decimal`
scalar: strings with two decimal places (`"10.00"`, not a JSON number).

```graphql
mutation {
  deposit(accountId: 104, amount: "10.00") { currency balance available }
  withdraw(accountId: 104, amount: "4.00") { currency balance available }
  transfer(fromAccountId: 101, toAccountId: 102, amount: "1.50") {
    from { balance available }
    to { balance available }
  }
}
```

`deposit` credits an account from outside the ledger. `withdraw` debits it
when `available` covers the amount. `transfer` moves money between two
different accounts of the same currency. A hold that is still reserved is
part of the balance but not part of `available`, so it cannot be withdrawn.

`monthlyStats` is one row per UTC month and currency, ordered by month then
currency code. The query below does not ask for `currency`. In this seed a
repeated month is EUR, then USD.


## Query results

Captured from the running service against the seed, before any mutation.
Both replicas returned the same JSON.

### Alice

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "currency": "USD",
          "balance": "5723.68",
          "available": "5408.18",
          "transactions": [
            {
              "amount": "2500.10",
              "createdAt": "2025-12-15T09:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-01-02T10:00:00.000Z"
            },
            {
              "amount": "0.20",
              "createdAt": "2026-01-02T10:05:00.000Z"
            },
            {
              "amount": "45.67",
              "createdAt": "2026-01-05T18:00:00.000Z"
            },
            {
              "amount": "45.67",
              "createdAt": "2026-01-06T03:00:00.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-01-10T12:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-01-15T09:00:00.000Z"
            },
            {
              "amount": "199.99",
              "createdAt": "2026-01-20T14:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-01-25T11:00:00.000Z"
            },
            {
              "amount": "20.00",
              "createdAt": "2026-01-31T23:59:59.999Z"
            },
            {
              "amount": "0.30",
              "createdAt": "2026-02-01T00:00:00.000Z"
            },
            {
              "amount": "12.34",
              "createdAt": "2026-02-01T04:30:00.000Z"
            },
            {
              "amount": "49.99",
              "createdAt": "2026-02-03T11:00:00.000Z"
            },
            {
              "amount": "33.33",
              "createdAt": "2026-02-10T10:00:00.000Z"
            },
            {
              "amount": "33.33",
              "createdAt": "2026-02-11T10:00:00.000Z"
            },
            {
              "amount": "33.33",
              "createdAt": "2026-02-12T10:00:00.000Z"
            },
            {
              "amount": "150.00",
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": "75.25",
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": "1100.00",
              "createdAt": "2026-02-20T12:00:00.000Z"
            },
            {
              "amount": "100.00",
              "createdAt": "2026-02-28T22:00:00.000Z"
            },
            {
              "amount": "300.00",
              "createdAt": "2026-03-05T10:00:00.000Z"
            },
            {
              "amount": "80.00",
              "createdAt": "2026-03-06T10:00:00.000Z"
            },
            {
              "amount": "64.50",
              "createdAt": "2026-03-07T10:00:00.000Z"
            },
            {
              "amount": "25.00",
              "createdAt": "2026-03-08T10:00:00.000Z"
            },
            {
              "amount": "25.00",
              "createdAt": "2026-03-09T10:00:00.000Z"
            },
            {
              "amount": "1000.00",
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": "2500.10",
              "createdAt": "2026-03-12T09:00:00.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-04-01T12:00:00.000Z"
            },
            {
              "amount": "9.97",
              "createdAt": "2026-12-01T08:00:00.000Z"
            }
          ]
        },
        {
          "currency": "USD",
          "balance": "501.23",
          "available": "301.23",
          "transactions": [
            {
              "amount": "1000.00",
              "createdAt": "2026-01-10T12:00:00.000Z"
            },
            {
              "amount": "1.23",
              "createdAt": "2026-02-01T00:00:01.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-03-20T12:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-04-01T12:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "972.62",
          "available": "972.62",
          "transactions": [
            {
              "amount": "1012.00",
              "createdAt": "2026-02-20T12:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-02-22T10:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-02-23T10:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-02-24T10:00:00.000Z"
            },
            {
              "amount": "19.99",
              "createdAt": "2026-03-03T10:00:00.000Z"
            },
            {
              "amount": "0.70",
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-26T10:00:00.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-04-02T10:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": []
        }
      ],
      "monthlyStats": [
        {
          "month": "2025-12",
          "income": "2500.10",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-01",
          "income": "2550.40",
          "expense": "265.66",
          "count": 7
        },
        {
          "month": "2026-02",
          "income": "1012.00",
          "expense": "59.97",
          "count": 4
        },
        {
          "month": "2026-02",
          "income": "226.77",
          "expense": "1212.33",
          "count": 10
        },
        {
          "month": "2026-03",
          "income": "20.69",
          "expense": "0.10",
          "count": 3
        },
        {
          "month": "2026-03",
          "income": "2500.10",
          "expense": "64.50",
          "count": 2
        },
        {
          "month": "2026-12",
          "income": "0.00",
          "expense": "9.97",
          "count": 1
        }
      ]
    }
  }
}
```

### Bob

```json
{
  "data": {
    "user": {
      "name": "Bob",
      "accounts": [
        {
          "currency": "USD",
          "balance": "620.57",
          "available": "560.57",
          "transactions": [
            {
              "amount": "1800.00",
              "createdAt": "2026-01-15T09:00:00.000Z"
            },
            {
              "amount": "250.00",
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": "125.00",
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": "150.00",
              "createdAt": "2026-02-14T10:00:00.000Z"
            },
            {
              "amount": "75.25",
              "createdAt": "2026-02-15T10:00:00.000Z"
            },
            {
              "amount": "500.00",
              "createdAt": "2026-02-18T12:00:00.000Z"
            },
            {
              "amount": "88.88",
              "createdAt": "2026-03-01T07:59:59.999Z"
            },
            {
              "amount": "400.00",
              "createdAt": "2026-03-10T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-15T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-16T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-17T10:00:00.000Z"
            },
            {
              "amount": "60.00",
              "createdAt": "2026-03-18T10:00:00.000Z"
            },
            {
              "amount": "10.00",
              "createdAt": "2026-03-19T10:00:00.000Z"
            },
            {
              "amount": "400.00",
              "createdAt": "2026-04-05T10:00:00.000Z"
            },
            {
              "amount": "400.00",
              "createdAt": "2026-04-20T10:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "309.40",
          "available": "309.40",
          "transactions": [
            {
              "amount": "460.00",
              "createdAt": "2026-02-18T12:00:00.000Z"
            },
            {
              "amount": "200.00",
              "createdAt": "2026-02-19T10:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": "0.70",
              "createdAt": "2026-03-25T10:00:00.000Z"
            },
            {
              "amount": "0.10",
              "createdAt": "2026-03-26T10:00:00.000Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "150.00",
          "available": "116.67",
          "transactions": [
            {
              "amount": "200.00",
              "createdAt": "2026-02-19T10:00:00.000Z"
            },
            {
              "amount": "50.00",
              "createdAt": "2026-03-01T10:00:00.000Z"
            },
            {
              "amount": "33.33",
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": "100.00",
              "createdAt": "2026-03-04T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "income": "1800.00",
          "expense": "250.00",
          "count": 2
        },
        {
          "month": "2026-02",
          "income": "460.00",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-02",
          "income": "125.00",
          "expense": "575.25",
          "count": 3
        },
        {
          "month": "2026-03",
          "income": "0.10",
          "expense": "0.70",
          "count": 2
        },
        {
          "month": "2026-03",
          "income": "10.00",
          "expense": "489.18",
          "count": 6
        },
        {
          "month": "2026-04",
          "income": "400.00",
          "expense": "400.00",
          "count": 2
        }
      ]
    }
  }
}
```

### Charlie

```json
{
  "data": {
    "user": {
      "name": "Charlie",
      "accounts": [
        {
          "currency": "USD",
          "balance": "1047.23",
          "available": "1047.23",
          "transactions": [
            {
              "amount": "1000.00",
              "createdAt": "2026-01-01T01:00:00.000Z"
            },
            {
              "amount": "250.00",
              "createdAt": "2026-01-20T10:00:00.000Z"
            },
            {
              "amount": "77.77",
              "createdAt": "2026-01-22T10:00:00.000Z"
            },
            {
              "amount": "125.00",
              "createdAt": "2026-02-02T10:00:00.000Z"
            },
            {
              "amount": "120.00",
              "createdAt": "2026-02-05T10:00:00.000Z"
            },
            {
              "amount": "120.00",
              "createdAt": "2026-02-06T10:00:00.000Z"
            },
            {
              "amount": "120.00",
              "createdAt": "2026-03-02T10:00:00.000Z"
            },
            {
              "amount": "5000.00",
              "createdAt": "2026-03-03T10:00:00.000Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": "0.00",
          "available": "0.00",
          "transactions": [
            {
              "amount": "300.00",
              "createdAt": "2026-03-04T10:00:00.000Z"
            },
            {
              "amount": "300.00",
              "createdAt": "2026-03-05T10:00:00.000Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-01",
          "income": "1250.00",
          "expense": "77.77",
          "count": 3
        },
        {
          "month": "2026-02",
          "income": "0.00",
          "expense": "245.00",
          "count": 2
        },
        {
          "month": "2026-03",
          "income": "120.00",
          "expense": "0.00",
          "count": 1
        }
      ]
    }
  }
}
```

