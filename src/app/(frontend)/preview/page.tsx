import Board from '../Board'
export default function Preview() {
  return (
    <Board
      name="Meera"
      sample
      initial={[
        { id: 'a', product: 'Customers for garments', quantity: 25, paise: 45000, status: 'Review' },
        { id: 'b', product: 'Cotton fabric supply', quantity: 500, paise: 12000, status: 'Approved' },
        { id: 'c', product: 'Café uniform partners', quantity: 12, paise: 85000, status: 'Review' },
        { id: 'd', product: 'Tailoring service bookings', quantity: 40, paise: 60000, status: 'Approved' },
        { id: 'e', product: 'Marketplace seller leads', quantity: 60, paise: 25000, status: 'Declined' },
      ]}
    />
  )
}
