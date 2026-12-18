import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda';
import { z } from 'zod';
import { ApiError } from '../services/errors.mjs';
const responseSchema = z.object({ status: z.number().int().min(200).max(599), body: z.unknown() });
let client;
export async function invokeDataApi(input, transport) {
  const result = await invokeFunction(process.env.RTSM_DATA_FUNCTION_ARN, input, transport);
  // The private data Lambda can be deployed independently of the website.
  if (result.status === 200 && /^\/api\/v1\/shops(?:[/?]|$)/.test(input.url)) {
    const shops = result.body?.items ?? [result.body];
    for (const shop of shops) {
      for (const key of Object.keys(shop)) {
        if (/^oven/i.test(key)) delete shop[key];
      }
    }
  }
  if (result.status === 200 && input.url.startsWith('/api/v1/stories/') && result.body)
    delete result.body.blocks;
  return result;
}
export async function invokeStaffApi(input, transport) {
  return invokeFunction(process.env.RTSM_STAFF_FUNCTION_ARN, input, transport);
}
async function invokeFunction(arn, input, transport) {
  if (!arn) throw new ApiError(503, 'Data service is not configured');
  client ??= new LambdaClient({
    region: process.env.RTSM_AWS_REGION || process.env.AWS_REGION,
    maxAttempts: 1,
  });
  try {
    const response = await (transport ?? client).send(
      new InvokeCommand({
        FunctionName: arn,
        InvocationType: 'RequestResponse',
        Payload: Buffer.from(JSON.stringify(input)),
      }),
    );
    if (response.FunctionError || !response.Payload) throw new Error('Data function failed');
    const result = responseSchema.parse(JSON.parse(Buffer.from(response.Payload).toString('utf8')));
    return result;
  } catch (error) {
    const categories = new Set([
      'TooManyRequestsException',
      'TimeoutError',
      'NetworkingError',
      'ServiceException',
      'AccessDeniedException',
    ]);
    const category = categories.has(error?.name) ? error.name : 'Other';
    console.error('Private service invocation failed', {
      service: arn === process.env.RTSM_STAFF_FUNCTION_ARN ? 'staff' : 'data',
      category,
    });
    throw new ApiError(503, 'Data service unavailable');
  }
}
