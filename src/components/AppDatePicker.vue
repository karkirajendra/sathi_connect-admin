<script setup lang="ts">
import { useTheme } from 'vuetify'
import FlatPickr from 'vue-flatpickr-component'
import monthSelectPlugin from 'flatpickr/dist/plugins/monthSelect'
import type { Options } from 'flatpickr/dist/types/options'

import 'flatpickr/dist/plugins/monthSelect/style.css'

interface Props {
  modelValue?: string
  label?: string
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  clearable?: boolean
  errorMessages?: string[]
  config?: Partial<Options>
  monthOnly?: boolean
  yearOnly?: boolean
  allowInput?: boolean
  disableFuture?: boolean
}

type FlatPickrInstance = InstanceType<typeof FlatPickr> & {
  fp?: {
    open: () => void
    calendarContainer?: HTMLElement
  }
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  label: '',
  disabled: false,
  readonly: false,
  clearable: false,
  errorMessages: () => [],
  config: () => ({}),
  monthOnly: false,
  yearOnly: false,
  allowInput: false,
  disableFuture: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
}>()

defineOptions({
  inheritAttrs: false,
})

const vuetifyTheme = useTheme()

const refFlatPicker = ref<FlatPickrInstance | null>(null)
const isCalendarOpen = ref(false)

const normalizeYearValue = (value: string): string => {
  return value.replace(/\D/g, '').slice(0, 4)
}

const displayValue = ref(
  props.yearOnly
    ? normalizeYearValue(String(props.modelValue ?? ''))
    : (props.modelValue ?? ''),
)

const currentYear = new Date().getFullYear()
const yearMenu = ref(false)
const yearPageCenter = ref(currentYear)

const selectedYear = computed<number | null>(() => {
  const year = normalizeYearValue(displayValue.value)

  return year.length === 4 ? Number(year) : null
})

const yearOptions = computed<number[]>(() => {
  const startYear = yearPageCenter.value - 7

  return Array.from({ length: 15 }, (_, index) => startYear + index)
})

const isFutureYear = (year: number) => {
  return props.disableFuture && year > currentYear
}

const flatpickrConfig = computed<Partial<Options>>(() => {
  const base: Partial<Options> = {
    dateFormat: 'Y-m-d',
    altInput: true,
    altFormat: 'F j, Y',
    ...props.config,
  }

  if (!base.appendTo && typeof document !== 'undefined')
    base.appendTo = document.body

  if (props.monthOnly) {
    return {
      ...base,
      plugins: [
        monthSelectPlugin({
          shorthand: false,
          dateFormat: 'Y-m',
          altFormat: 'F Y',
        }),
      ],
    }
  }

  if (props.disableFuture && !props.yearOnly) {
    return {
      ...base,
      maxDate: 'today',
    }
  }

  return base
})

watch(
  () => props.modelValue,
  value => {
    // When yearOnly, normalise whatever arrives (number, full date string, plain year)
    // so the text field always shows exactly 4 digits.
    if (props.yearOnly) {
      displayValue.value = normalizeYearValue(String(value ?? ''))
    } else {
      displayValue.value = value ?? ''
    }
  },
)

const updateThemeClassInCalendar = () => {
  const calendarContainer = refFlatPicker.value?.fp?.calendarContainer

  if (!calendarContainer) return

  const themeName = vuetifyTheme.global.name.value

  calendarContainer.classList.add(`v-theme--${themeName}`)
}

const handleTextInput = (value: string | number | null) => {
  const inputValue = String(value ?? '')

  if (props.yearOnly) {
    const year = normalizeYearValue(inputValue)

    if (props.disableFuture && year.length === 4 && Number(year) > currentYear) {
      displayValue.value = props.modelValue ?? ''
      
      return
    }

    displayValue.value = year
    emit('update:modelValue', year)

    if (year.length === 4)
      yearPageCenter.value = Number(year)

    return
  }

  displayValue.value = inputValue
  emit('update:modelValue', inputValue)
}

const handlePickerInput = (value: string) => {
  displayValue.value = value
  emit('update:modelValue', value)
}

const handlePickerOpen = () => {
  isCalendarOpen.value = true
  updateThemeClassInCalendar()
}

const handlePickerClose = () => {
  isCalendarOpen.value = false
}

const handleBlur = () => {
  emit('blur')
}

const handleClear = () => {
  displayValue.value = ''
  emit('update:modelValue', '')
}

const openYearPicker = async () => {
  if (props.disabled || props.readonly) return

  yearPageCenter.value = selectedYear.value ?? currentYear
  yearMenu.value = true

  await nextTick()
}

const openCalendar = () => {
  if (props.disabled || props.readonly) return

  if (props.yearOnly) {
    openYearPicker()

    return
  }

  refFlatPicker.value?.fp?.open()
}

const selectYear = (year: number) => {
  if (isFutureYear(year)) return

  const value = String(year)

  displayValue.value = value
  emit('update:modelValue', value)
  yearPageCenter.value = year
  yearMenu.value = false
}

const previousYearPage = () => {
  yearPageCenter.value -= 15
}

const nextYearPage = () => {
  yearPageCenter.value += 15
}

onMounted(() => {
  updateThemeClassInCalendar()
})
</script>

<template>
  <div class="app-date-picker-wrapper">
    <template v-if="yearOnly">
      <VMenu
        v-model="yearMenu"
        :close-on-content-click="false"
        location="bottom start"
        width="320"
      >
        <template #activator="{ props: menuActivatorProps }">
          <VTextField
            v-bind="menuActivatorProps"
            :model-value="displayValue"
            :label="label"
            :placeholder="placeholder"
            :disabled="disabled"
            :readonly="readonly || !allowInput"
            variant="outlined"
            :clearable="clearable"
            :error-messages="errorMessages"
            prepend-inner-icon="ri-calendar-line"
            density="comfortable"
            inputmode="numeric"
            maxlength="4"
            @update:model-value="handleTextInput"
            @click="openCalendar"
            @click:clear="handleClear"
            @blur="handleBlur"
          >
            <template #label>
              <slot name="label">
                {{ label }}
              </slot>
            </template>
          </VTextField>
        </template>

        <div class="flatpickr-calendar app-year-picker-calendar open">
          <div class="flatpickr-months app-year-picker-header">
            <span
              class="flatpickr-prev-month"
              role="button"
              tabindex="0"
              @click="previousYearPage"
              @keydown.enter="previousYearPage"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 17 17"
              >
                <path d="M5.207 8.471l7.146 7.147-.707.707L3.793 8.471 11.646.618l.707.707z" />
              </svg>
            </span>

            <div class="flatpickr-current-month">
              <span class="cur-month">
                Select year
              </span>
            </div>

            <span
              class="flatpickr-next-month"
              role="button"
              tabindex="0"
              @click="nextYearPage"
              @keydown.enter="nextYearPage"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 17 17"
              >
                <path d="M13.207 8.472L5.354 16.325l-.707-.707 7.146-7.146L4.647 1.325l.707-.707z" />
              </svg>
            </span>
          </div>

          <div class="app-year-picker-grid">
            <button
              v-for="year in yearOptions"
              :key="year"
              type="button"
              class="app-year-picker-year"
              :class="{
                selected: selectedYear === year,
                today: currentYear === year && selectedYear !== year,
                disabled: isFutureYear(year),
              }"
              :disabled="isFutureYear(year)"
              @click="selectYear(year)"
            >
              {{ year }}
            </button>
          </div>
        </div>
      </VMenu>
    </template>

    <template v-else>
      <VTextField
        :model-value="displayValue"
        :label="label"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly || !allowInput"
        variant="outlined"
        :clearable="clearable"
        :error-messages="errorMessages"
        prepend-inner-icon="ri-calendar-line"
        density="comfortable"
        @update:model-value="handleTextInput"
        @click="openCalendar"
        @click:clear="handleClear"
        @blur="handleBlur"
      >
        <template #label>
          <slot name="label">
            {{ label }}
          </slot>
        </template>
      </VTextField>

      <FlatPickr
        ref="refFlatPicker"
        :model-value="modelValue"
        :config="flatpickrConfig"
        :placeholder="placeholder"
        :disabled="disabled"
        class="flat-picker-hidden"
        @update:model-value="handlePickerInput"
        @on-open="handlePickerOpen"
        @on-close="handlePickerClose"
      />
    </template>
  </div>
</template>

<style lang="scss">
@use "flatpickr/dist/flatpickr.css";

.app-date-picker-wrapper {
  position: relative;
}

.flat-picker-hidden {
  position: absolute;
  opacity: 0;
  pointer-events: none;
  width: 0;
  height: 0;
}

.flatpickr-calendar {
  border-radius: 8px;
  background-color: rgb(var(--v-theme-surface));
  box-shadow: 0px 8px 24px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(var(--v-border-color), 0.12);
  padding: 8px;
  width: 320px;

  .flatpickr-months {
    padding: 8px 0 12px;

    .flatpickr-month {
      height: 36px;
    }

    .flatpickr-current-month {
      font-size: 1rem;
      font-weight: 600;
      color: rgba(var(--v-theme-on-surface), 0.87);

      .flatpickr-monthDropdown-months {
        font-weight: 600;
        appearance: none;
        background: transparent;
        border: none;
        color: rgba(var(--v-theme-on-surface), 0.87);
      }

      .numInputWrapper {
        input.cur-year {
          font-weight: 600;
          color: rgba(var(--v-theme-on-surface), 0.87);
        }
      }
    }

    .flatpickr-prev-month,
    .flatpickr-next-month {
      fill: rgba(var(--v-theme-on-surface), 0.6);
      padding: 8px;
      border-radius: 4px;
      transition: all 0.2s;

      &:hover {
        background: rgba(var(--v-theme-on-surface), 0.08);

        svg {
          fill: rgba(var(--v-theme-on-surface), 0.87);
        }
      }

      svg {
        width: 14px;
        height: 14px;
        fill: rgba(var(--v-theme-on-surface), 0.6);
        stroke: none;
      }
    }
  }

  .flatpickr-weekdays {
    margin: 8px 0;

    .flatpickr-weekday {
      color: rgba(var(--v-theme-on-surface), 0.6);
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  }

  .flatpickr-days {
    width: 100%;

    .dayContainer {
      width: 100%;
      min-width: 100%;
      max-width: 100%;
    }
  }

  .flatpickr-day {
    color: rgba(var(--v-theme-on-background), 0.87);
    border-radius: 6px;
    font-weight: 500;
    height: 40px;
    line-height: 40px;
    max-width: 40px;
    transition: all 0.2s ease;
    border: none;

    &.today {
      border: 2px solid rgb(var(--v-theme-primary));
      background-color: transparent;
      color: rgb(var(--v-theme-primary));
      font-weight: 600;

      &:hover {
        background-color: rgba(var(--v-theme-primary), 0.08);
      }
    }

    &.selected,
    &.selected:hover {
      background: rgb(var(--v-theme-primary));
      color: rgb(var(--v-theme-on-primary));
      font-weight: 600;
      box-shadow: 0px 2px 4px rgba(var(--v-theme-primary), 0.3);
      border: none;
    }

    &.inRange {
      background: rgba(var(--v-theme-primary), 0.12) !important;
      color: rgb(var(--v-theme-primary));
      box-shadow: none !important;
      border: none;
    }

    &.startRange,
    &.endRange {
      background: rgb(var(--v-theme-primary)) !important;
      color: rgb(var(--v-theme-on-primary));
      font-weight: 600;
      box-shadow: 0px 2px 4px rgba(var(--v-theme-primary), 0.3);
    }

    &.prevMonthDay,
    &.nextMonthDay {
      color: rgba(var(--v-theme-on-background), 0.38);
    }

    &.flatpickr-disabled {
      color: rgba(var(--v-theme-on-background), 0.26);
      cursor: not-allowed;
    }

    &:hover:not(.selected):not(.startRange):not(.endRange):not(.flatpickr-disabled) {
      background: rgba(var(--v-theme-on-surface), 0.08);
      color: rgba(var(--v-theme-on-surface), 0.87);
      border: none;
    }
  }

  &.open {
    z-index: 20100 !important;
  }

  &::before,
  &::after {
    display: none;
  }

  &.hasTime {
    .flatpickr-time {
      border-top: 1px solid rgba(var(--v-border-color), 0.12);
      margin-top: 8px;
      padding-top: 12px;

      input,
      .flatpickr-am-pm {
        color: rgba(var(--v-theme-on-surface), 0.87);
        font-weight: 500;

        &:hover,
        &:focus {
          background: rgba(var(--v-theme-on-surface), 0.04);
        }
      }

      .flatpickr-time-separator {
        color: rgba(var(--v-theme-on-surface), 0.6);
      }
    }
  }

  .flatpickr-monthSelect-months {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 4px 0 8px;

    .flatpickr-monthSelect-month {
      flex: 1 0 calc(33.333% - 4px);
      text-align: center;
      padding: 10px 4px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.875rem;
      font-weight: 500;
      color: rgba(var(--v-theme-on-surface), 0.87);
      transition: all 0.2s ease;
      border: none;

      &:hover:not(.selected):not(.flatpickr-disabled) {
        background: rgba(var(--v-theme-on-surface), 0.08);
        color: rgba(var(--v-theme-on-surface), 0.87);
      }

      &.selected {
        background: rgb(var(--v-theme-primary));
        color: #ffffff !important;
        font-weight: 600;
        box-shadow: 0px 2px 4px rgba(var(--v-theme-primary), 0.3);
      }

      &.today {
        border: 2px solid rgb(var(--v-theme-primary));
        color: rgb(var(--v-theme-primary));
        font-weight: 600;

        &:hover:not(.selected) {
          background: rgba(var(--v-theme-primary), 0.08);
        }
      }

      &.flatpickr-disabled {
        color: rgba(var(--v-theme-on-background), 0.26);
        cursor: not-allowed;
      }
    }
  }
}

.app-year-picker-calendar {
  position: static;
  display: block;
  opacity: 1;
  visibility: visible;
  transform: none;
  pointer-events: auto;
}

.app-year-picker-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;

  .flatpickr-current-month {
    position: static;
    left: auto;
    width: auto;
    padding: 0;
    height: 36px;
    display: flex;
    align-items: center;
  }

  .flatpickr-prev-month,
  .flatpickr-next-month {
    position: static;
    height: auto;
  }
}

.app-year-picker-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 4px 0 8px;
}

.app-year-picker-year {
  min-width: 0;
  width: 100%;
  padding: 10px 4px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.87);
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.2s ease;

  &:hover:not(.selected) {
    background: rgba(var(--v-theme-on-surface), 0.08);
    color: rgba(var(--v-theme-on-surface), 0.87);
  }

  &:disabled,
  &.disabled {
    color: rgba(var(--v-theme-on-surface), 0.38);
    cursor: not-allowed;

    &:hover {
      background: transparent;
    }
  }

  &.selected {
    background: rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-on-primary));
    font-weight: 600;
    box-shadow: 0px 2px 4px rgba(var(--v-theme-primary), 0.3);
  }

  &.today {
    border: 2px solid rgb(var(--v-theme-primary));
    color: rgb(var(--v-theme-primary));
    font-weight: 600;

    &:hover {
      background: rgba(var(--v-theme-primary), 0.08);
    }
  }
}
</style>