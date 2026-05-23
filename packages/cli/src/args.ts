/**
 * Argument parsing for the perf-toolkit CLI. Pure + testable; the bin wires it
 * to the commands.
 *
 *   perf-toolkit --url <url> --dynamic [--path <src>] [--format dev|exec] [--json] [--output <f>]
 *   perf-toolkit --static --path <src>          [--format dev|exec] [--json] [--output <f>]
 *   perf-toolkit report --from <findings.json>  [--format dev|exec]           [--output <f>]
 */

export type ReportFormat = 'dev' | 'exec';

export interface CliArgs {
  readonly command: 'audit' | 'report';
  readonly url?: string;
  readonly path?: string;
  readonly dynamic: boolean;
  readonly static: boolean;
  readonly json: boolean;
  readonly format: ReportFormat;
  readonly from?: string;
  readonly output?: string;
}

export class ArgError extends Error {}

export function parseArgs(argv: readonly string[]): CliArgs {
  const command = argv[0] === 'report' ? 'report' : 'audit';
  const rest = command === 'report' ? argv.slice(1) : argv;

  let url: string | undefined;
  let path: string | undefined;
  let from: string | undefined;
  let output: string | undefined;
  let format: ReportFormat = 'dev';
  let dynamic = false;
  let isStatic = false;
  let json = false;

  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    switch (a) {
      case '--url':
        url = rest[(i += 1)];
        break;
      case '--path':
        path = rest[(i += 1)];
        break;
      case '--from':
        from = rest[(i += 1)];
        break;
      case '--output':
        output = rest[(i += 1)];
        break;
      case '--format': {
        const f = rest[(i += 1)];
        if (f !== 'dev' && f !== 'exec')
          throw new ArgError(`--format must be dev|exec, got "${f}"`);
        format = f;
        break;
      }
      case '--dynamic':
        dynamic = true;
        break;
      case '--static':
        isStatic = true;
        break;
      case '--json':
        json = true;
        break;
      default:
        throw new ArgError(`unknown argument: ${a}`);
    }
  }

  if (command === 'report') {
    if (!from) throw new ArgError('report requires --from <findings.json>');
    return {
      command,
      dynamic,
      static: isStatic,
      json,
      format,
      from,
      ...(output ? { output } : {}),
    };
  }

  if (dynamic && !url) throw new ArgError('--dynamic requires --url <url>');
  if (isStatic && !path) throw new ArgError('--static requires --path <src>');
  if (!dynamic && !isStatic) {
    throw new ArgError('specify --dynamic --url <url> or --static --path <src>');
  }

  return {
    command,
    dynamic,
    static: isStatic,
    json,
    format,
    ...(url ? { url } : {}),
    ...(path ? { path } : {}),
    ...(output ? { output } : {}),
  };
}
