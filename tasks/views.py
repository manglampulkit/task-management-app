from django.shortcuts import render
from rest_framework.decorators import (
    api_view,
    permission_classes
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Task
from .serializers import TaskSerializer
from drf_spectacular.utils import extend_schema


@extend_schema(
    responses={200: TaskSerializer, 201: TaskSerializer}
)
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def task_list_create(request):

    if request.method == "GET":

        if request.user.role == "ADMIN":
            tasks = Task.objects.all()
        else:
            tasks = Task.objects.filter(
                created_by=request.user
            )
        serializer = TaskSerializer(
            tasks,
            many=True
        )

        return Response(serializer.data)

    elif request.method == "POST":

        serializer = TaskSerializer(
            data=request.data
        )

        if serializer.is_valid():

            serializer.save(
                created_by=request.user
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
    

@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def task_detail(request, id):

    try:
        task = Task.objects.get(id=id)

    except Task.DoesNotExist:

        return Response(
            {"error": "Task not found"},
            status=status.HTTP_404_NOT_FOUND
        )
    if (
        task.created_by != request.user
        and request.user.role != "ADMIN"
        ):
        return Response(
            {"error": "Permission denied"},
            status=status.HTTP_403_FORBIDDEN
        )
    if request.method == "GET":

        serializer = TaskSerializer(task)
        return Response(serializer.data)
    
    elif request.method == "PUT":

        serializer = TaskSerializer(
            task,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
    
    elif request.method == "DELETE":
        
        task.delete()

        return Response(
            {"message": "Task deleted successfully"},
            status=status.HTTP_204_NO_CONTENT
        )