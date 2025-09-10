import React, { useCallback, useEffect, useState } from "react";
import { Task, TaskStatus } from "../type";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { KanbanColumnHeader } from "./Kanban-column-header";
import { KanbanCard } from "./kanban-card";

interface DataKanbanProps {
  data: Task[];
  onChange:(tasks:{$id:string;status:TaskStatus;position:number}[])=>void
}
const boards: TaskStatus[] = [
  TaskStatus.BACKLOG,
  TaskStatus.TODO,
  TaskStatus.IN_PROGRESS,
  TaskStatus.IN_REVIEW,
  TaskStatus.DONE,
];

type TasksState = {
  [key in TaskStatus]: Task[];
};

export const DataKanban = ({ data,onChange}: DataKanbanProps) => {
  const [tasks, setTasks] = useState<TasksState>(() => {
    const initialTasks: TasksState = {
      [TaskStatus.BACKLOG]: [],
      [TaskStatus.TODO]: [],
      [TaskStatus.IN_PROGRESS]: [],
      [TaskStatus.IN_REVIEW]: [],
      [TaskStatus.DONE]: [],
    };
    //boards.forEach(board=>initialTasks[board]=[]);
    data.forEach((task) => {
      initialTasks[task.status].push(task);
    });

    Object.keys(initialTasks).forEach((status) => {
      initialTasks[status as TaskStatus].sort(
        (a, b) => a.position - b.position
      );
    });
    return initialTasks;
  });

  useEffect(()=>{
    const newTasks: TasksState = {
      [TaskStatus.BACKLOG]: [],
      [TaskStatus.TODO]: [],
      [TaskStatus.IN_PROGRESS]: [],
      [TaskStatus.IN_REVIEW]: [],
      [TaskStatus.DONE]: [],
    };

    data.forEach((task) => {
      newTasks[task.status].push(task);
    });

    Object.keys(newTasks).forEach((status) => {
      newTasks[status as TaskStatus].sort(
        (a, b) => a.position - b.position
      );
    });

    setTasks(newTasks)



  },[data])

  const onDragEnd = useCallback((result: DropResult) => {
    if (!result.destination) return;
    const { destination, source } = result;
    const sourceStatus = source.droppableId as TaskStatus;
    const destStatus = destination.droppableId as TaskStatus;
    let updatesPayload: {
      $id: string;
      status: TaskStatus;
      position: number;
    }[] = [];
    setTasks((prevTasks) => {
      const newTasks = { ...prevTasks };

      //safley remove the task from source coloumn

      const sourceColumn = [...newTasks[sourceStatus]];
      const [movedTask] = sourceColumn.splice(source.index, 1);

      //if there is no movetask

      if (!movedTask) {
        console.error("No task found at the source index");
        return prevTasks;
      }

      const updatedMovedTask =
        sourceStatus !== destStatus
          ? { ...movedTask, status: destStatus }
          : movedTask;
      //update the source column
      newTasks[sourceStatus] = sourceColumn;

      //add task to destcolumn
      const destcolumn=[...newTasks[destStatus]]
      destcolumn.splice(destination.index,0,updatedMovedTask)
      newTasks[destStatus]=destcolumn;

      //prepare minimal update payloads
      updatesPayload = [];

      //always update the moved task
      updatesPayload.push({
        $id: updatedMovedTask.$id,
        status: destStatus,
        position:Math.min((destination.index+1)*1000,1_000_000),
      })

      //update position for affected tasks
      newTasks[destStatus].forEach((task,index)=>{
        if(task && task.$id !== updatedMovedTask.$id){
            const newPosition=Math.min((index+1)*1000,1_000_000);
            if(task.position!==newPosition){
              updatesPayload.push({
                  $id: task.$id,
                  status:destStatus,
                  position: newPosition,
              })
            }
        }
      })

      //if the task moved between columns,updates positions in the source column

      if(sourceStatus!==destStatus){
        newTasks[sourceStatus].forEach((task,index)=>{
          if(task){
            const newPosition=Math.min((index+1)*1000,1_000_000);
            if(task.position!==newPosition){
              updatesPayload.push({
                  $id: task.$id,
                  status: sourceStatus,
                  position: newPosition,
              })
            }
          }
        })
      }

      return newTasks
    });

    onChange(updatesPayload)
  }, [onChange]);

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex overflow-x-auto space-x-4 p-2 scrollbar-thin scrollbar-thumb-gray-500 scrollbar-track-gray-200 scrollbar-thumb-rounded-full">
        {boards.map((board) => {
          return (
            <div
              key={board}
              className="flex-1 bg-muted p-2 rounded-lg shadow-md min-w-[250px] max-w-[300px]"
            >
              <KanbanColumnHeader
                board={board}
                taskCount={tasks[board].length}
              />
              <Droppable droppableId={board}>
                {(provided) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className="min-h-[200px] py-2 overflow-y-auto max-h-[500px] scrollbar-thin scrollbar-thumb-gray-400 scrollbar-thumb-rounded-full"
                  >
                    {tasks[board].map((task, index) => (
                      <Draggable
                        key={task.$id}
                        draggableId={task.$id}
                        index={index}
                      >
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                          >
                            <KanbanCard task={task} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
};
