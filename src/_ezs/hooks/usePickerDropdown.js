import { useCallback, useState } from 'react'

const usePickerDropdown = () => {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [isPickerOpen, setIsPickerOpen] = useState(false)

  const onPickerOpen = useCallback(() => {
    setDropdownOpen(false)
    setIsPickerOpen(true)
  }, [])

  const onPickerClose = useCallback(() => {
    setIsPickerOpen(false)
  }, [])

  return {
    dropdownOpen,
    setDropdownOpen,
    isPickerOpen,
    onPickerOpen,
    onPickerClose
  }
}

export default usePickerDropdown
