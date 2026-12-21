#!/usr/bin/env node
import { main } from '../skills/task-board/scripts/cli.mjs';

main().catch(error => {
  console.error(`[task-board] ${error.message}`);
  process.exitCode = 1;
});
