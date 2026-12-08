import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthContext'
import { useProjects } from './ProjectsContext'
import ProjectReportForm from './ProjectReportForm'

function Block({ label, text }) {
  if (!text) return null
  return (
    <div className="mt-3">
      <h3 className="text-sm font-semibold">{label}</h3>
      <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{text}</p>
    </div>
  )
}

export default function ProjectReportSection({ project, canEdit }) {
  const { user } = useAuth()
  const { saveReport } = useProjects()
  const [editing, setEditing] = useState(false)

  const report = project.report

    const handleSave = async (data) => {
    if (await saveReport(project.id, data)) setEditing(false)
  }

  return (
    <div className="mt-4 rounded bg-white p-4 shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Post-project report</h2>
        {report ? (
          <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
            Submitted
          </span>
        ) : (
          <span className="rounded bg-yellow-100 px-2 py-0.5 text-xs font-semibold text-yellow-800">
            Required to complete
          </span>
        )}
      </div>

      {editing && canEdit && (
        <div className="mt-3">
          <ProjectReportForm
            submitLabel={report ? 'Save changes' : 'Save report'}
            initialValues={
              report
                ? {
                    summary: report.summary,
                    outcomes: report.outcomes,
                    participantCount: String(report.participantCount),
                    challenges: report.challenges ?? '',
                    lessons: report.lessons ?? '',
                  }
                : undefined
            }
            onSubmit={handleSave}
            onCancel={() => setEditing(false)}
          />
        </div>
      )}

      {!editing && !report && (
        <>
          <p className="mt-2 text-sm text-gray-600">
            No report yet. A project can't be marked completed until its report is written.
          </p>
          {canEdit && (
            <button
              onClick={() => setEditing(true)}
              className="mt-3 rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800"
            >
              Write report
            </button>
          )}
        </>
      )}

      {!editing && report && (
        <>
          <p className="mt-1 text-xs text-gray-500">
            By {report.submittedByName} ·{' '}
            {format(parseISO(report.updatedAt), 'MMM d, yyyy h:mm a')}
          </p>

          <Block label="Summary" text={report.summary} />
          <Block label="Outcomes" text={report.outcomes} />

          <div className="mt-3">
            <h3 className="text-sm font-semibold">Participants</h3>
            <p className="mt-1 text-sm text-gray-700">{report.participantCount}</p>
          </div>

          <Block label="Challenges" text={report.challenges} />
          <Block label="Lessons learned" text={report.lessons} />

          {canEdit && (
            <button
              onClick={() => setEditing(true)}
              className="mt-3 rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100"
            >
              Edit report
            </button>
          )}
        </>
      )}
    </div>
  )
}