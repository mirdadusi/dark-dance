# Reviewing reports in The Ashen Vale

The realm owner needs to assign someone to review player reports regularly, provide a monitored contact for safety concerns and appeals, and set a backup retention policy. The game has no public administration endpoint. Review requires local access to the private game data directory. Keep that directory outside web assets and restrict it to the server account.

## Review a case

Run the following command on the host from the Compose project. Use a private terminal. The output can contain offensive text or personal information.

```sh
docker compose exec game node src/server/moderate.js list
```

For a local Node server, run `node src/server/moderate.js list` as the same user with the same `VELTHRAIN_DATA_DIR` as the game. Existing installations can keep `DARK_DANCE_DATA_DIR` when `VELTHRAIN_DATA_DIR` is unset. The default directory is `~/.dark-dance/worlds`. Development mode uses `~/.dark-dance/dev-worlds`. All times in the output are Unix milliseconds.

Match the case ID, target, reason and any reported message. A player report without a message is an allegation. Review available context before acting. Avoid copying chat or account details into public tickets, logs or screenshots.

| Decision | Command inside the game container |
| --- | --- |
| Close without action | `node src/server/moderate.js dismiss CASE_ID` |
| Disable outgoing chat for 24 hours | `node src/server/moderate.js mute CASE_ID` |
| Disconnect the player and prevent sign-in for seven days | `node src/server/moderate.js suspend CASE_ID` |
| Lift restrictions on appeal | `node src/server/moderate.js restore PLAYER_ID` |

Replace placeholders with the case's `id` or the `player` value under `active`. With Compose, prefix each command with `docker compose exec game`. Suspended players can still delete their own account with their password.

The CLI queues one decision at a time in `ashen-vale.dd-world.json.review`. The running server normally processes it within a second. It checks the report age again when applying a decision, including after a failed save. If 30 days have elapsed since filing, the server discards the queued decision and leaves existing restrictions unchanged. Run `list` again to verify that the case has closed and check active restrictions. If a command remains pending, check the game process, volume, permissions, hard link support and available disk space. The server retries failed saves. Keep a single game server writer per data directory.

## Data handling

- A session keeps up to 150 received messages in memory to validate reports. Only a message actually delivered to the reporting socket can be attached. Players cannot submit arbitrary text as evidence.
- The private checkpoint stores up to 512 pending cases with random IDs, time, reason, reporter and target IDs, plus the specific message if reported. The limit is five reports per account per hour. Short-lived timestamps enforce that limit across reconnections.
- Closing a case or deleting either account removes the report. The running server expires cases after 30 days, checking once a minute and when it reopens the realm. It removes expired restrictions and rate-limit timestamps too. Ordinary unreported chat stays out of checkpoints.
- Public account deletion verifies the password and replaces the checkpoint before acknowledging success. It also removes market listings, sales, social links and clan membership. Private party mages, exported keys and solo saves are separate.
- External backups, infrastructure logs and copies held by other players are outside this process. Apply the operator's retention and deletion procedures to backups before any restoration. Never restore an old checkpoint directly over a live realm.
