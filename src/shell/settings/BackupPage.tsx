import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type ChangeEvent } from 'react'
import {
  BackupImportError,
  backupFileName,
  parseBackupFile,
  summarizeBackup,
  useRepo,
  type BackupFile,
  type ImportMode,
  type ImportTableResult,
} from '@/core/data'
import { Button, Card, ConfirmSheet, Field, Page, SubmitReason } from '@/core/ui'
import s from './settings.module.css'

/** 설정 > 백업: JSON 내보내기, 가져오기(검증 → 미리보기 → 병합/전체 교체 → 실행) */
export default function BackupPage() {
  return (
    <Page title="백업" backTo="/settings">
      <ExportCard />
      <ImportCard />
    </Page>
  )
}

function ExportCard() {
  const repo = useRepo()
  const exportAll = useMutation({
    mutationFn: async () => {
      const file = await repo.exportAll()
      downloadJson(file, backupFileName())
    },
  })
  return (
    <Card title="내보내기">
      <p className={s.text}>내 데이터 전체를 JSON 파일로 내려받아요. 다른 기기나 계정으로 옮길 때도 써요.</p>
      <SubmitReason>{exportAll.error ? '내보내지 못했어요. 잠시 후 다시 시도해 주세요.' : null}</SubmitReason>
      <Button block variant="secondary" onClick={() => exportAll.mutate()} disabled={exportAll.isPending}>
        {exportAll.isPending ? '만드는 중…' : 'JSON 파일 내려받기'}
      </Button>
    </Card>
  )
}

function ImportCard() {
  const repo = useRepo()
  const queryClient = useQueryClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<BackupFile | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [mode, setMode] = useState<ImportMode>('merge')
  const [confirming, setConfirming] = useState(false)
  const [result, setResult] = useState<ImportTableResult[] | null>(null)

  const importAll = useMutation({
    mutationFn: (args: { file: BackupFile; mode: ImportMode }) => repo.importAll(args.file, args.mode),
    onSuccess: async (counts) => {
      setConfirming(false)
      setFile(null)
      setResult(counts)
      if (inputRef.current) inputRef.current.value = ''
      // 가져온 데이터로 모든 화면을 다시 읽는다
      await queryClient.invalidateQueries()
    },
  })

  const onPick = async (e: ChangeEvent<HTMLInputElement>) => {
    setFile(null)
    setFileError(null)
    setResult(null)
    importAll.reset()
    const picked = e.target.files?.[0]
    if (!picked) return
    let json: unknown
    try {
      json = JSON.parse(await picked.text())
    } catch {
      setFileError('JSON 파일이 아니에요.')
      return
    }
    const result = parseBackupFile(json)
    if (result.ok) setFile(result.file)
    else setFileError(result.error)
  }

  const run = () => file && importAll.mutate({ file, mode })
  const importError = importAll.error
    ? importAll.error instanceof BackupImportError
      ? importAll.error.message
      : '가져오지 못했어요. 잠시 후 다시 시도해 주세요.'
    : null

  return (
    <Card title="가져오기">
      <p className={s.text}>내보낸 JSON 파일을 골라 주세요. 내용을 확인한 뒤 가져와요.</p>
      <Field label="백업 파일" error={fileError}>
        <input ref={inputRef} type="file" accept="application/json,.json" className={s.fileInput} onChange={onPick} />
      </Field>
      {result && <ImportResultTable result={result} />}

      {file && (
        <>
          <section className={s.preview} aria-label="가져올 내용 미리보기">
            <h3 className={s.previewTitle}>가져올 내용</h3>
            <p className={s.muted}>{formatExportedAt(file.exportedAt)}에 만든 백업</p>
            <table className={s.summary}>
              <thead>
                <tr>
                  <th scope="col">항목</th>
                  <th scope="col">건수</th>
                </tr>
              </thead>
              <tbody>
                {summarizeBackup(file).map((row) => (
                  <tr key={row.table}>
                    <td>{row.label}</td>
                    <td>
                      <strong>{row.count.toLocaleString('ko-KR')}건</strong>
                      {row.deleted > 0 && <span className={s.muted}> (삭제된 항목 {row.deleted}건 별도)</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <Field label="가져오는 방법" required>
            <div className={s.choices} role="radiogroup" aria-label="가져오는 방법">
              <label className={s.choice}>
                <input type="radio" name="import-mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
                <span className={s.choiceText}>
                  <strong>병합</strong>
                  같은 항목은 더 최근에 고친 쪽을 남기고, 없는 항목은 추가해요. 지금 데이터는 지워지지 않아요.
                </span>
              </label>
              <label className={s.choice}>
                <input type="radio" name="import-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                <span className={s.choiceText}>
                  <strong>전체 교체</strong>
                  지금 데이터를 지우고 백업 파일 내용으로 바꿔요. (프로필의 아이디는 그대로)
                </span>
              </label>
            </div>
          </Field>

          {!confirming && <SubmitReason>{importError}</SubmitReason>}
          <Button block onClick={() => (mode === 'replace' ? setConfirming(true) : run())} disabled={importAll.isPending}>
            {importAll.isPending && !confirming ? '가져오는 중…' : '가져오기'}
          </Button>
        </>
      )}

      <ConfirmSheet
        open={confirming}
        title="전체 교체"
        confirmLabel="지우고 가져오기"
        danger
        busy={importAll.isPending}
        error={importError}
        onClose={() => setConfirming(false)}
        onConfirm={run}
      >
        <p>지금 데이터를 모두 지우고 백업 파일 내용으로 바꿀까요?</p>
        <p className={s.text}>먼저 '내보내기'로 지금 데이터를 받아 두면 되돌릴 수 있어요.</p>
      </ConfirmSheet>
    </Card>
  )
}

/** 가져오기를 마친 뒤 테이블별 결과 */
function ImportResultTable({ result }: { result: ImportTableResult[] }) {
  const n = (v: number) => (v ? v.toLocaleString('ko-KR') : '-')
  return (
    <section className={s.preview} aria-label="가져오기 결과">
      <p className={s.success}>가져오기를 마쳤어요.</p>
      <table className={s.summary}>
        <thead>
          <tr>
            <th scope="col">항목</th>
            <th scope="col">추가</th>
            <th scope="col">바뀜</th>
            <th scope="col">그대로</th>
            <th scope="col">삭제</th>
          </tr>
        </thead>
        <tbody>
          {result.map((r) => (
            <tr key={r.table}>
              <td>{r.label}</td>
              <td>{n(r.inserted)}</td>
              <td>{n(r.updated)}</td>
              <td>{n(r.skipped)}</td>
              <td>{n(r.deleted)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s.muted}>그대로: 지금 데이터가 같거나 더 최근이라 바꾸지 않은 항목 (병합)</p>
    </section>
  )
}

function downloadJson(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function formatExportedAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })
}
