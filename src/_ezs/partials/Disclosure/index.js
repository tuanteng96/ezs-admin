import { useEffect, useRef } from 'react'
import useDisclosure from 'src/_ezs/hooks/useDisclosure'

function Disclosure({ children, initialState, syncKey, isOpen, onToggle }) {
  const isControlled = typeof isOpen === 'boolean'
  const {
    isOpen: internalIsOpen,
    toggle: internalToggle,
    setIsOpen
  } = useDisclosure(initialState)

  useEffect(() => {
    if (!isControlled) {
      setIsOpen(initialState)
    }
  }, [initialState, syncKey, isControlled, setIsOpen])

  const panelId = useRef(
    `disclosure-panel-${Math.random().toString(36).substring(2, 9)}`
  ).current
  const buttonId = useRef(
    `disclosure-button-${Math.random().toString(36).substring(2, 9)}`
  ).current

  // The `children` is a function that receives the state and logic
  return children({
    isOpen: isControlled ? isOpen : internalIsOpen,
    toggle: isControlled ? onToggle || (() => {}) : internalToggle,
    panelId,
    buttonId
  })
}

export default Disclosure
