require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const readline = require('readline');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { provisionInitialManager } = require('../services/managerProvisionService');

const parseArgs = (argv) => {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = 'true';
    }
  }
  return args;
};

const promptField = (rl, label, { hidden = false } = {}) => {
  return new Promise((resolve) => {
    if (!hidden || !process.stdin.isTTY) {
      rl.question(label, (answer) => resolve(answer));
      return;
    }

    process.stdout.write(label);
    const stdin = process.stdin;
    const onData = (char) => {
      const str = char.toString('utf8');
      if (str === '\n' || str === '\r' || str === '\u0004') {
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
      } else {
        process.stdout.clearLine(0);
        process.stdout.cursorTo(0);
        process.stdout.write(label + '*'.repeat(rl.line.length));
      }
    };
    stdin.on('data', onData);
    rl.question('', (answer) => resolve(answer));
  });
};

const run = async () => {
  const args = parseArgs(process.argv.slice(2));

  let name = args.name || process.env.INIT_MANAGER_NAME || '';
  let email = args.email || process.env.INIT_MANAGER_EMAIL || '';
  let phone = args.phone || process.env.INIT_MANAGER_PHONE || '';
  let password = args.password || process.env.INIT_MANAGER_PASSWORD || '';
  const propertyCode = args.property || args['property-code'] || process.env.INIT_MANAGER_PROPERTY_CODE || '';
  const propertyId = args['property-id'] || '';

  if (!name || !email || !phone || !password) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    try {
      if (!name) name = await promptField(rl, 'Manager Full Name: ');
      if (!email) email = await promptField(rl, 'Manager Email: ');
      if (!phone) phone = await promptField(rl, 'Manager Phone: ');
      if (!password) password = await promptField(rl, 'Manager Password (min 6 chars): ', { hidden: true });
    } finally {
      rl.close();
    }
  }

  await connectDB();

  try {
    const created = await provisionInitialManager({
      name,
      email,
      password,
      phone,
      propertyCode,
      propertyId,
    });

    console.log('Initial management account provisioned successfully:');
    console.log(`  Name:  ${created.name}`);
    console.log(`  Email: ${created.email}`);
    console.log(`  Role:  ${created.role}`);
    if (created.propertyId) {
      console.log(`  Property ID: ${created.propertyId}`);
    }
  } catch (error) {
    console.error(`Provisioning failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

run();
