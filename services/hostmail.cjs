'use strict';
const {createHmac, randomBytes} = require('node:crypto');

async function deliver(msg) {
  const app = 'dps';
  const endpoint = 'http://127.0.0.1:3415/_outbound/v1/dps';
  const secret = process.env.HOSTINGER_MAIL_KEY || '';
  if (!/^[a-f0-9]{64}$/.test(secret)) throw new Error('Mail service unavailable');
  const id = randomBytes(16).toString('hex');
  const ts = String(Math.floor(Date.now()/1000));
  const body = JSON.stringify(msg);
  const mac = createHmac('sha256', secret).update(app+'\n'+ts+'\n'+id+'\n'+body).digest('hex');
  const response = await fetch(endpoint, {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(60000),
    headers:{'Content-Type':'application/json','X-HM-Time':ts,'X-HM-ID':id,'X-HM-MAC':mac}, body
  });
  if (response.status !== 200) throw new Error('Mail request failed '+response.status);
  const result = await response.json();
  if (result.status !== 'accepted' || result.id !== id) throw new Error('Mail receipt unavailable');
  return result;
}
async function sendMail(options) {
  try {
    const msg = {senderAddress: process.env.FROM_EMAIL || 'noreply@drpaystub.net',
      recipients:{to:[{address:options.to}]},
      content:{subject:options.subject,html:options.html||'',plainText:options.text||''}};
    if (options.attachments?.length) msg.attachments = options.attachments;
    const receipt = await deliver(msg);
    console.info('[Mail] Recipient server accepted', receipt.id);
    return true;
  } catch { console.error('[Mail] Acceptance unconfirmed'); return false; }
}
module.exports = {deliver,sendMail};
