export const useDashboardSocket = () => {
    const socket = new WebSocket(
        'ws://localhost:8000/ws/dashboard/'
    )

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data)

        console.log(data)
    }

    return { socket }
}