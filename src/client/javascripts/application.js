import {
  createAll,
  Button,
  CharacterCount,
  Checkboxes,
  ErrorSummary,
  NotificationBanner,
  Radios,
  SkipLink,
  Tabs
} from 'govuk-frontend'
import { SortableTable } from '@ministryofjustice/frontend'

import { initSelectAll } from './select-all.js'

createAll(Button)
createAll(CharacterCount)
createAll(Checkboxes)
createAll(ErrorSummary)
createAll(NotificationBanner)
createAll(Radios)
createAll(SkipLink)
createAll(Tabs)
createAll(SortableTable)

initSelectAll()
