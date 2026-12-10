import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { auth } from './lib/auth';
import { normalizePhrase } from './lib/job-priority';

type Project = { id: number; title: string; status: string };
type ProjectPage = { data: Project[]; nextCursor: number | null };
type ProjectDetail = { data: { skills: { skillId: number; skill: { name: string }; evidence: string | null }[] } };

export function ResumeProjectEvidence({ userId, skill, onUse }: { userId: number; skill: string; onUse: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const projects = useInfiniteQuery({
    queryKey: ['projects', userId],
    enabled: open,
    staleTime: 0,
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam, signal }) => auth.api<ProjectPage>(`/api/projects?limit=20${pageParam === undefined ? '' : `&afterId=${pageParam}`}`, { signal }),
    getNextPageParam: page => page.nextCursor ?? undefined,
  });
  const detail = useQuery({
    queryKey: ['project', userId, Number(projectId)],
    enabled: open && !!projectId,
    staleTime: 0,
    queryFn: ({ signal }) => auth.api<ProjectDetail>(`/api/projects/${projectId}`, { signal }),
  });
  const choices = projects.data?.pages.flatMap(page => page.data) ?? [];
  const evidence = detail.isSuccess ? detail.data.data.skills.filter(link => normalizePhrase(link.skill.name) === normalizePhrase(skill) && link.evidence?.trim()) : [];

  if (!open) return <button className="button secondary" type="button" onClick={() => setOpen(true)}>Choose saved project evidence</button>;

  return <div className="goal-field">
    <label htmlFor="resume-evidence-project">Saved project</label>
    <select id="resume-evidence-project" value={projectId} onChange={event => setProjectId(event.target.value)}>
      <option value="">Choose a project</option>
      {choices.map(project => <option key={project.id} value={project.id}>{project.title}{project.status === 'PLANNED' ? ' (planned)' : ''}</option>)}
    </select>
    {projects.isPending && <p role="status">Loading projects…</p>}
    {projects.isError && <p role="alert">Could not load projects. <button type="button" onClick={() => projects.refetch()}>Retry projects</button></p>}
    {projects.isSuccess && !choices.length && <p>Add a project in <Link to="/projects">Projects</Link> to use its skill evidence here.</p>}
    {projects.hasNextPage && <button className="button secondary" type="button" disabled={projects.isFetching} onClick={() => projects.fetchNextPage()}>Load more projects</button>}
    {projectId && detail.isPending && <p role="status">Loading project evidence…</p>}
    {projectId && detail.isError && <p role="alert">Could not load project evidence. <button type="button" onClick={() => detail.refetch()}>Retry evidence</button></p>}
    {detail.isSuccess && !evidence.length && <p>This project has no saved evidence for {skill}. Choose another project or write your own bullet.</p>}
    {evidence.map(link => <div key={link.skillId}>
      <blockquote className="skill-notes">{link.evidence}</blockquote>
      <button className="button secondary" type="button" onClick={() => { if (link.evidence) onUse(link.evidence.trim()); }}>Use this evidence</button>
    </div>)}
  </div>;
}
