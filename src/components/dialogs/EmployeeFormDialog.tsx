
import { useState, type FormEvent } from 'react'
import {
    Button,
    CloseButton,
    Dialog,
    Field,
    Input,
    Portal,
    SimpleGrid,
    Text,
} from '@chakra-ui/react'

import {
    EMPTY_EMPLOYEE_FORM,
    EMPLOYEE_FIELDS,
    type Employee,
    type EmployeeFormValues,
} from '@/types/employee'

interface EmployeeFormDialogProps {
    open: boolean
    employee: Employee | null
    onClose: () => void
    onSubmit: (values: EmployeeFormValues) => Promise<void>
}

export default function EmployeeFormDialog({
    open,
    employee,
    onClose,
    onSubmit,
}: EmployeeFormDialogProps) {
    const [values, setValues] = useState<EmployeeFormValues>(() =>
        employee
            ? {
                f_name: employee.f_name,
                m_name: employee.m_name,
                l_name: employee.l_name,
                ext_name: employee.ext_name,
                email: employee.email,
                phone: employee.phone,
            }
            : EMPTY_EMPLOYEE_FORM
    )

    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const handleChange = (
        key: keyof EmployeeFormValues,
        value: string
    ) => {
        setValues((previous) => ({
            ...previous,
            [key]: value,
        }))

        if (error) setError('')
    }

    const validateForm = (data: EmployeeFormValues): string => {
        const {
            f_name,
            l_name,
            email,
            phone,
        } = data

        if (!f_name || !l_name || !email || !phone) {
            return 'First name, last name, email, and phone are required.'
        }

        if (email.length > 254) {
            return 'Email address must not exceed 254 characters.'
        }

        const emailPattern =
            /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

        if (!emailPattern.test(email)) {
            return 'Please enter a valid email address.'
        }

        const phonePattern = /^\+?[0-9\s().-]+$/
        const digits = phone.replace(/\D/g, '')

        if (!phonePattern.test(phone) || digits.length < 7 || digits.length > 15) {
            return 'Enter a valid phone number containing 7–15 digits.'
        }

        const fields = Object.values(data)

        if (fields.some((value) => value.length > 100)) {
            return 'Each field must contain 100 characters or fewer.'
        }

        return ''
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault()

        if (saving) return

        const normalized: EmployeeFormValues = {
            f_name: values.f_name.trim(),
            m_name: values.m_name.trim(),
            l_name: values.l_name.trim(),
            ext_name: values.ext_name.trim(),
            email: values.email.trim().toLowerCase(),
            phone: values.phone.trim(),
        }

        const validationError = validateForm(normalized)

        if (validationError) {
            setError(validationError)
            return
        }

        setError('')
        setSaving(true)

        try {
            await onSubmit(normalized)
            onClose()
        } catch {
            setError('Unable to save employee. Please check your information and try again.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog.Root
            open={open}
            onOpenChange={(details) => {
                if (!details.open && !saving) onClose()
            }}
            placement="center"
        >
            <Portal>
                <Dialog.Backdrop />

                <Dialog.Positioner px="1rem">
                    <Dialog.Content maxW="32rem" borderRadius="sm">
                        <form onSubmit={handleSubmit}>
                            <Dialog.Header>
                                <Dialog.Title fontSize="1.125rem">
                                    {employee ? 'Update Employee' : 'Add Employee'}
                                </Dialog.Title>
                            </Dialog.Header>

                            <Dialog.Body>
                                <SimpleGrid
                                    columns={{ base: 1, md: 2 }}
                                    gap="0.875rem"
                                >
                                    {EMPLOYEE_FIELDS.map((field) => (
                                        <Field.Root
                                            key={field.key}
                                            required={field.required}
                                        >
                                            <Field.Label fontSize="0.8125rem">
                                                {field.label}
                                            </Field.Label>

                                            <Input
                                                type={field.type ?? 'text'}
                                                value={values[field.key]}
                                                onChange={(e) =>
                                                    handleChange(
                                                        field.key,
                                                        e.target.value
                                                    )
                                                }
                                                placeholder={field.placeholder}
                                                maxLength={100}
                                                required={field.required}
                                                h="2.5rem"
                                                fontSize="0.875rem"
                                                autoComplete={
                                                    field.key === 'email'
                                                        ? 'email'
                                                        : field.key === 'phone'
                                                            ? 'tel'
                                                            : 'off'
                                                }
                                            />
                                        </Field.Root>
                                    ))}
                                </SimpleGrid>

                                {error && (
                                    <Text
                                        mt="3"
                                        color="fg.error"
                                        fontSize="sm"
                                        role="alert"
                                    >
                                        {error}
                                    </Text>
                                )}
                            </Dialog.Body>

                            <Dialog.Footer gap="0.5rem">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={saving}
                                    onClick={onClose}
                                >
                                    Cancel
                                </Button>

                                <Button
                                    type="submit"
                                    size="sm"
                                    loading={saving}
                                    disabled={saving}
                                >
                                    {employee ? 'Update' : 'Add'}
                                </Button>
                            </Dialog.Footer>

                            <Dialog.CloseTrigger asChild>
                                <CloseButton size="sm" disabled={saving} />
                            </Dialog.CloseTrigger>
                        </form>
                    </Dialog.Content>
                </Dialog.Positioner>
            </Portal>
        </Dialog.Root>
    )
}
