import { useState } from 'react'
import {
  BottomSheet,
  Button,
  Chip,
  Icon,
  LargeTitle,
  ListGroup,
  ListRow,
  MoneyText,
  NavBar,
  Segmented,
  Toggle,
  UndoBar,
} from '../ui'

type FloorTab = 'ground' | 'upstairs'

export function DevUiPage() {
  const [floor, setFloor] = useState<FloorTab>('ground')
  const [quickMode, setQuickMode] = useState(true)
  const [notifications, setNotifications] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [longSheetOpen, setLongSheetOpen] = useState(false)
  const [undoVisible, setUndoVisible] = useState(false)
  const [undoStatus, setUndoStatus] = useState<string>('Ready')

  return (
    <div className="flex-1 flex flex-col pb-gutter-xl">
      <NavBar
        backLabel="Home"
        backTo="/home"
        title="UI Kitchen Sink"
        subtitle="Dev only"
        right={
          <Button variant="plain" className="px-gutter-xs py-gutter-xs" onClick={() => setSheetOpen(true)}>
            Sheet
          </Button>
        }
      />

      <LargeTitle
        title="Components"
        right={<MoneyText amount={28460} className="font-headline text-headline-md text-light-on-surface" />}
      />

      <main className="px-page-margin pt-gutter-md flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface px-gutter-xs">
            Chips
          </h2>
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-wrap gap-gutter-sm">
            <Chip tone="green">Paid</Chip>
            <Chip tone="amber">Partial</Chip>
            <Chip tone="red">Overdue</Chip>
            <Chip tone="blue">Move-in</Chip>
            <Chip tone="gray">Vacant</Chip>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface px-gutter-xs">
            Segmented
          </h2>
          <Segmented
            ariaLabel="Floor level"
            value={floor}
            onChange={setFloor}
            options={[
              { value: 'ground', label: 'Ground' },
              { value: 'upstairs', label: 'Upstairs' },
            ]}
          />
          <p className="font-body text-body-sm text-light-on-surface-variant px-gutter-xs">
            Selected: {floor}
          </p>
        </section>

        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface px-gutter-xs">
            Buttons
          </h2>
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <Button variant="primary" className="flex-1">
                Primary
              </Button>
              <Button variant="secondary">Secondary</Button>
            </div>
            <div className="flex items-center gap-gutter-md">
              <Button variant="plain">Plain action</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="primary" disabled>
                Disabled
              </Button>
            </div>
            <Button variant="primary" fullWidth onClick={() => setSheetOpen(true)}>
              Open BottomSheet
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setLongSheetOpen(true)}>
              Open Scrollable BottomSheet
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface px-gutter-xs">
            Toggle & Icons & MoneyText
          </h2>
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <Toggle checked={quickMode} onChange={setQuickMode} label="Quick mode" />
              <Toggle checked={notifications} onChange={setNotifications} label="Alerts" />
              <Toggle checked={false} onChange={() => {}} disabled label="Disabled" />
            </div>
            <div className="flex items-center gap-gutter-lg text-primary">
              <Icon name="home" filled size={22} />
              <Icon name="payments" size={22} />
              <Icon name="receipt_long" size={22} />
              <Icon name="build" size={22} />
              <Icon name="check_circle" filled size={22} className="text-status-green-text" />
            </div>
            <div className="flex items-center gap-gutter-lg font-body text-body-md text-light-on-surface">
              <MoneyText amount={0} />
              <MoneyText amount={440} />
              <MoneyText amount={1234} />
              <MoneyText amount={-250} className="text-error" />
            </div>
          </div>
        </section>

        <ListGroup title="Grouped list">
          <ListRow label="Maple St" value="$3,580" chevron onClick={() => setSheetOpen(true)} />
          <ListRow
            label="Luke"
            description="Admin"
            value="Active"
          />
          <ListRow label="Settings" to="/settings" chevron />
          <ListRow label="Add property" leftIcon="add" tone="primary" onClick={() => {}} />
          <ListRow label="Sign out" leftIcon="logout" tone="destructive" onClick={() => {}} />
        </ListGroup>

        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface px-gutter-xs">
            UndoBar
          </h2>
          <div className="bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <Button
                variant="secondary"
                onClick={() => {
                  setUndoStatus('Counting down...')
                  setUndoVisible(true)
                }}
              >
                Show UndoBar (5s)
              </Button>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {undoStatus}
              </span>
            </div>
            {undoVisible ? (
              <UndoBar
                message="Cash $460 recorded · Tom"
                durationMs={5000}
                onUndo={() => {
                  setUndoVisible(false)
                  setUndoStatus('Undone')
                }}
                onDone={() => {
                  setUndoVisible(false)
                  setUndoStatus('Committed')
                }}
              />
            ) : null}
          </div>
        </section>
      </main>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sara Lee"
        showCloseButton
      >
        <div className="flex flex-col gap-gutter-lg pb-gutter-sm">
          <div className="flex items-center justify-between">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Room 4 · <MoneyText amount={440} /> per fortnight
            </p>
            <Chip tone="amber">Partial</Chip>
          </div>
          <div className="flex flex-col items-center py-gutter-sm">
            <MoneyText
              amount={220}
              className="font-display text-display-lg-mobile text-light-on-surface"
            />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Due today
            </span>
          </div>
          <div className="flex items-center gap-gutter-md">
            <Button variant="primary" className="flex-1" onClick={() => setSheetOpen(false)}>
              Cash received $220
            </Button>
            <Button variant="secondary" onClick={() => setSheetOpen(false)}>
              Transfer
            </Button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={longSheetOpen}
        onClose={() => setLongSheetOpen(false)}
        title="Scrollable Sheet"
        showCloseButton
      >
        <div className="flex flex-col gap-gutter-sm pb-gutter-md">
          {Array.from({ length: 24 }, (_, idx) => (
            <div
              key={idx}
              className="px-gutter-lg py-gutter-md rounded-md bg-light-surface-container flex items-center justify-between"
            >
              <span className="font-body text-body-md text-light-on-surface">
                Payment #{idx + 1}
              </span>
              <MoneyText
                amount={220 + idx * 10}
                className="font-label text-label-md text-light-on-surface"
              />
            </div>
          ))}
        </div>
      </BottomSheet>
    </div>
  )
}
