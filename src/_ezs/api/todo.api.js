import http from 'src/_ezs/utils/http'

const ToDoAPI = {
  list: body => http.post('/api/v6/UserToDo@ToDoList', JSON.stringify(body)),
  schedulerList: body =>
    http.post('/api/v6/UserToDo@TodoSchedulerList', JSON.stringify(body)),
  schedulerDelete: body =>
    http.post('/api/v6/UserToDo@TodoSchedulerDelete', JSON.stringify(body)),
  schedulerEdit: body =>
    http.post('/api/v6/UserToDo@TodoSchedulerEdit', JSON.stringify(body)),
  edit: body => http.post('/api/v6/UserToDo@ToDoEdit', JSON.stringify(body)),
  delete: body => http.post('/api/v6/UserToDo@ToDoDelete', JSON.stringify(body))
}

export default ToDoAPI
