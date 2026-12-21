#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AuthStore } from './store.mjs';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(SERVER_DIR, 'data'));

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--key') args.key = argv[++i];
    else if (token === '--label') args.label = argv[++i];
    else if (token === '--role') args.role = argv[++i];
    else if (token === '--readonly') args.readonly = true;
    else if (token === '--no-token') args.noToken = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else if (token.startsWith('-')) throw new Error(`未知参数：${token}`);
    else args._.push(token);
  }
  return args;
}

function printHelp() {
  console.log(`task-board-server 管理命令（使用 DATA_DIR 环境变量，默认服务端 data 目录）

用法：node admin.mjs <命令> [参数]

命令：
  create-project <项目名> [--key <项目标识>] [--label <令牌备注>] [--readonly] [--no-token]
      创建项目，并默认生成一个令牌（--readonly 生成只读令牌）
  create-token <项目标识> [--label <备注>] [--role write|readonly]
      为已有项目生成新令牌（令牌只在本次输出中显示，请立即保存）
  list-projects
      查看项目列表与有效令牌数
  delete-project <项目标识>
      删除项目及其全部令牌、任务数据（不可恢复）
  list-tokens <项目标识>
      查看项目令牌元数据（不显示令牌明文）
  revoke-token <令牌ID>
      吊销令牌（保留记录，客户端立即失效）
  delete-token <令牌ID>
      删除令牌记录（永久删除，客户端立即失效）
  help
      查看帮助`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  if (!command || args.help) {
    printHelp();
    return;
  }
  const auth = new AuthStore({ dataDir: DATA_DIR });
  try {
    if (command === 'create-project') {
      const name = args._[1];
      if (!name) throw new Error('用法：create-project <项目名> [--key ...] [--label ...]');
      const project = auth.createProject({ name, key: args.key });
      console.log(`项目已创建：${project.name}（key: ${project.key}）`);
      if (!args.noToken) {
        const role = args.readonly ? 'readonly' : 'write';
        const token = auth.createToken(project.key, {
          label: args.label || (role === 'readonly' ? 'readonly' : 'default'),
          role,
        });
        console.log(`令牌 ID：${token.id}（${role}）`);
        console.log('令牌明文（只显示本次，请立即保存）：');
        console.log(token.token);
      }
      return;
    }
    if (command === 'create-token') {
      const projectKey = args._[1];
      if (!projectKey) throw new Error('用法：create-token <项目标识> [--label ...] [--role write|readonly]');
      const token = auth.createToken(projectKey, {
        label: args.label || 'default',
        role: args.role || 'write',
      });
      console.log(`令牌 ID：${token.id}（${token.role}，项目 ${token.projectName}/${token.projectKey}）`);
      console.log('令牌明文（只显示本次，请立即保存）：');
      console.log(token.token);
      return;
    }
    if (command === 'list-projects') {
      const projects = auth.listProjects();
      if (!projects.length) {
        console.log('暂无项目，可执行：node admin.mjs create-project <项目名>');
        return;
      }
      for (const project of projects) {
        console.log(`${project.key}\t${project.name}\t令牌数 ${project.tokenCount}\t创建于 ${project.createdAt}`);
      }
      return;
    }
    if (command === 'delete-project') {
      const projectKey = args._[1];
      if (!projectKey) throw new Error('用法：delete-project <项目标识>');
      const project = auth.deleteProject(projectKey);
      console.log(`已删除项目：${project.name}（key: ${project.key}），其令牌与任务数据已清除`);
      return;
    }
    if (command === 'list-tokens') {
      const projectKey = args._[1];
      if (!projectKey) throw new Error('用法：list-tokens <项目标识>');
      const tokens = auth.listTokens(projectKey);
      if (!tokens.length) {
        console.log('该项目暂无令牌');
        return;
      }
      for (const token of tokens) {
        console.log(
          `${token.id}\t${token.role}\t${token.revoked ? '已吊销' : '有效'}\t${token.label || '-'}\t最近使用 ${token.lastUsedAt || '从未'}`,
        );
      }
      return;
    }
    if (command === 'revoke-token') {
      const tokenId = args._[1];
      if (!tokenId) throw new Error('用法：revoke-token <令牌ID>');
      auth.revokeToken(tokenId);
      console.log(`已吊销令牌：${tokenId}`);
      return;
    }
    if (command === 'delete-token') {
      const tokenId = args._[1];
      if (!tokenId) throw new Error('用法：delete-token <令牌ID>');
      auth.deleteToken(tokenId);
      console.log(`已删除令牌：${tokenId}`);
      return;
    }
    throw new Error(`未知命令：${command}（运行 node admin.mjs help 查看用法）`);
  } finally {
    auth.close();
  }
}

try {
  main();
} catch (error) {
  console.error(`[task-board-admin] ${error.message}`);
  process.exitCode = 1;
}
