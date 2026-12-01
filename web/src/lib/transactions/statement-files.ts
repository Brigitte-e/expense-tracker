import * as z from 'zod';

// Mirrors the API's checks, so mistakes show before anything is uploaded. The
// API lets .xls through but can't parse it, so it isn't offered here.
export const STATEMENT_EXTENSIONS = '.csv,.xlsx';
const MAX_BYTES = 10 * 1024 * 1024;

function fileProblem({ name, size }: File): string | undefined {
  if (!/\.(csv|xlsx)$/i.test(name)) return 'is not a CSV or XLSX file';
  if (size === 0) return 'is empty';
  if (size > MAX_BYTES) return 'is larger than 10 MB';
}

export const uploadFormSchema = z.object({
  accountId: z.string().min(1, 'Choose an account'),
  files: z
    .array(z.instanceof(File))
    .min(1, 'Choose at least one file')
    .superRefine((files, context) => {
      const problems = files.flatMap((file) => {
        const problem = fileProblem(file);
        return problem ? [`${file.name} ${problem}`] : [];
      });
      if (problems.length > 0) {
        context.addIssue({ code: 'custom', message: problems.join('. ') });
      }
    }),
});

export type UploadValues = { accountId: string; files: File[] };
