import { describe, expect, it } from 'vitest';
import { inferJobPriorities } from './job-priority';

describe('job priority inference', () => {
  it('reads section headings and resets at unrelated headings', () => {
    const posting = 'Required skills:\n- React and SQL\nNice-to-haves:\n- Docker\nResponsibilities:\n- Use Git';
    expect(Object.fromEntries(inferJobPriorities(posting, ['React', 'SQL', 'Docker', 'Git']))).toEqual({
      react: 'required', sql: 'required', docker: 'preferred', git: 'unspecified',
    });
  });

  it('handles inline qualifiers without passing them to later lines', () => {
    const posting = 'Required: C++; Docker is preferred.\nGit and JavaScript.\nPython is a plus.';
    expect(Object.fromEntries(inferJobPriorities(posting, ['C++', 'Docker', 'Git', 'Java', 'Python']))).toEqual({
      'c++': 'required', docker: 'preferred', git: 'unspecified', java: 'unspecified', python: 'preferred',
    });
  });

  it('leaves conflicting, mixed, and negated priority wording unspecified', () => {
    const posting = 'SQL is required.\nSQL is preferred.\nDocker is not required.\nJava is required and Git is a plus.';
    expect(Object.fromEntries(inferJobPriorities(posting, ['SQL', 'Docker', 'Java', 'Git']))).toEqual({
      sql: 'unspecified', docker: 'unspecified', java: 'unspecified', git: 'unspecified',
    });
  });
});
