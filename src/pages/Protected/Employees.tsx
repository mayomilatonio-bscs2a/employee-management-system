
import { useMemo, useState } from 'react'
import {
    Button,
    HStack,
    Heading,
    Input,
    Stack,
    Text,
    Box,
} from '@chakra-ui/react'
import { LuPlus, LuSearch, LuUsers } from 'react-icons/lu'

import EmployeeFormDialog from '@/components/dialogs/EmployeeFormDialog'
import EmployeeTable from '@/components/Employees/EmployeeTable'
import { useEmployees } from '@/hooks/useEmployees'
import type { Employee, EmployeeFormValues } from '@/types/employee'
import { useAuth } from '@/context/AuthContext'

export default function Employees() {
    const { isAdmin } = useAuth()

    const {
        employees,
        loading,
        addEmployee,
        updateEmployee,
        deleteEmployee,
    } = useEmployees(isAdmin)

    const [dialogOpen, setDialogOpen] = useState(false)
    const [selected, setSelected] = useState<Employee | null>(null)
    const [search, setSearch] = useState('')
    const [sortOrder, setSortOrder] = useState('az')

    const filteredEmployees = useMemo(() => {
        const query = search.trim().toLowerCase()

        const filtered = employees.filter((employee) => {
            const searchableFields = [
                employee.f_name,
                employee.m_name,
                employee.l_name,
                employee.ext_name,
                ...(isAdmin ? [employee.email, employee.phone] : []),
            ]

            return searchableFields.some((field) =>
                (field || '').toLowerCase().includes(query)
            )
        })

        return [...filtered].sort((a, b) => {
            const nameA = `${a.l_name} ${a.f_name}`.toLowerCase()
            const nameB = `${b.l_name} ${b.f_name}`.toLowerCase()

            return sortOrder === 'az'
                ? nameA.localeCompare(nameB)
                : nameB.localeCompare(nameA)
        })
    }, [employees, search, sortOrder, isAdmin])

    const handleAddClick = () => {
        setSelected(null)
        setDialogOpen(true)
    }

    const handleEditClick = (employee: Employee) => {
        setSelected(employee)
        setDialogOpen(true)
    }

    const handleSubmit = async (values: EmployeeFormValues) => {
        if (selected) {
            await updateEmployee(selected.id, values)
        } else {
            await addEmployee(values)
        }
    }

    return (
        <Stack w="100%" gap="1.25rem">

            {/* Page Header */}
            <HStack
                justify="space-between"
                align="center"
                flexWrap="wrap"
                gap="0.75rem"
            >
                <Box>
                    <Heading
                        fontSize={{ base: '1.25rem', md: '1.5rem' }}
                        fontWeight="600"
                    >
                        Employees
                    </Heading>

                    <Text color="fg.muted" fontSize="sm" mt={1}>
                        Manage and view employee records.
                    </Text>
                </Box>

                {isAdmin && (
                    <Button
                        size={{ base: 'xs', md: 'sm' }}
                        onClick={handleAddClick}
                    >
                        <LuPlus /> Add Employee
                    </Button>
                )}
            </HStack>

            {/* Search and Sorting */}
            <Stack
                direction={{ base: 'column', md: 'row' }}
                gap={3}
                align={{ base: 'stretch', md: 'center' }}
            >
                <HStack flex="1" gap={2}>
                    <LuSearch />

                    <Input
                        placeholder={
                            isAdmin
                                ? 'Search name, email, or phone...'
                                : 'Search employee name...'
                        }
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        size="md"
                    />
                </HStack>

                <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid var(--chakra-colors-border)',
                        background: 'var(--chakra-colors-bg-panel)',
                        color: 'inherit',
                        minWidth: '150px',
                    }}
                >
                    <option value="az">Name: A–Z</option>
                    <option value="za">Name: Z–A</option>
                </select>
            </Stack>

            {/* Employee Count */}
            <HStack justify="space-between">
                <HStack gap={2}>
                    <LuUsers />
                    <Text fontSize="sm" fontWeight="medium">
                        {loading
                            ? 'Loading employees...'
                            : `${filteredEmployees.length} employee(s) found`}
                    </Text>
                </HStack>

                {search && (
                    <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setSearch('')}
                    >
                        Clear Search
                    </Button>
                )}
            </HStack>

            {/* Employee Table */}
            {loading ? (
                <Text color="fg.muted" textAlign="center" py={8}>
                    Loading employee records...
                </Text>
            ) : (
                <EmployeeTable
                    employees={filteredEmployees}
                    isAdmin={isAdmin}
                    onEdit={handleEditClick}
                    onDelete={deleteEmployee}
                />
            )}

            {/* Employee Form */}
            {isAdmin && dialogOpen && (
                <EmployeeFormDialog
                    key={selected?.id ?? 'new'}
                    open={dialogOpen}
                    employee={selected}
                    onClose={() => setDialogOpen(false)}
                    onSubmit={handleSubmit}
                />
            )}

        </Stack>
    )
}
