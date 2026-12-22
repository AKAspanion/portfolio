Splitify keeps track of shared costs. You make a group for a trip, a flat or an event, add the people in it, and record who paid for what. It then tells everyone what they owe. An expense can be divided equally, by exact amounts or by percentages, and more than one person can have paid for it. Amounts are in rupees.

It began in February 2024, when most of it was built in about two months. After a long pause, it was largely rebuilt in November 2026 to be faster and to work offline.

## Untangling who owes whom

After a week away with friends, the raw list of debts is a mess. Asha owes Ben for lunch, Ben owes Chitra for the taxi, and Chitra owes Asha for the tickets. Paying each of those separately is pointless when most of them cancel out.

Splitify first works out one number for each person: everything they paid, minus everything they used. Some people end up above zero and some below. Then it repeats a single step:

1. Take the person who owes the most and the person who is owed the most.
2. Have the first pay the second as much as settles one of them completely.
3. Carry on until everyone is at zero.

Every payment finishes at least one person, and the last one finishes two. So a group of six never needs more than five payments, however many expenses there were. This simple method doesn't always find the smallest possible number, but the result is short and easy to follow. The full list of who owes whom for what is still there for anyone who wants to check it.

## Balances are never stored

Splitify stores only what happened: expenses, payments and shares. Your browser works out the balances from them. There is no running total that could drift away from the entries behind it and leave people arguing about which one is right. Settling up is recorded in the same way, as a payment from one person to another, so it needs no special arithmetic. It is only left out when the group's total spending is added up, since paying back a friend isn't spending.

The amounts in an expense can't be edited once it is saved. You can correct the description. For anything else you delete the expense and add it again. Balances therefore move only when an expense is added or deleted, and the group's activity shows each of those.

## Adding an expense with no signal

You can open Splitify without a connection, look at any group you have seen before, add an expense and record a payment. The new entry appears straight away, marked "Waiting to sync".

The interesting cases come later, when the phone is back online:

- **The same expense is sent twice.** A request can reach the server while its reply gets lost, so the phone tries again. Each expense gets its identity on the phone, before it is sent. When the server says it already has that one, the app counts it as a success.
- **The server says no.** You might have been removed from the group while you were offline. The app then takes that one entry back out, leaves everything else as it was, and tells you why.
- **The app was closed in the meantime.** Waiting entries are kept on the device, and sending resumes the next time you open it.

Actions that could collide with what other people are doing, such as deleting a group or changing its members, are switched off until you are connected.

## Removing the server

The first version drew its pages on a server, which read from a MySQL database. In early testing that was very slow. The rebuild took the server out of the middle. The site is now a set of ready-made files, and the browser reads and writes the database directly through Firebase.

That moves an important job. With no server code to check each request, the rules about who may see or change a group have to live with the database itself. Every query and every change carries its own rule, so only members of a group can reach it. A few jobs still run on a server, such as sending notifications and making reports.

There was no old data to move. The company that hosted the first database had deleted it for inactivity during the pause, so the new one started empty.

## Where it stands

Splitify is live and in active development, as a website you can install. Members can get a notification when something changes in their group.

Support for other currencies has been decided but isn't available yet. The plan is to fix the exchange rate on the day a group is created, so that a balance which was settled yesterday can't come unsettled today because a rate moved.
